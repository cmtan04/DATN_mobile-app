const { randomUUID } = require("node:crypto");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");

const backendRequire = createRequire(resolve(process.cwd(), "package.json"));
const tag = randomUUID().replaceAll("-", "");
const schema = "uc07_mobile_e2e_" + tag;
const password = "E2e-" + randomUUID();
const code = (label) => "BK-UC07-" + label + "-" + tag.slice(0, 6).toUpperCase();
const codes = {
  soon: code("SOON"),
  later: code("LATER"),
  stuck: code("STUCK"),
  rejected: code("REJ"),
  noShow: code("NOSHOW"),
  hourly: code("HOURLY"),
};

let connection;
let migrations;
let app;
let created = false;
let cleaning;
let phase = "configuration";

function tell(message, onSent) {
  if (process.connected) process.send(message, onSent);
  else onSent?.();
}

function cleanup() {
  if (cleaning) return cleaning;
  cleaning = (async () => {
    try {
      if (app) {
        app.getHttpServer().closeAllConnections();
        await app.close();
      }
      if (migrations?.isInitialized) await migrations.destroy();
    } finally {
      try {
        if (created) {
          await connection.query("DROP DATABASE " + schema);
        }
      } finally {
        await connection?.end();
      }
    }
  })();
  return cleaning;
}

async function start() {
  backendRequire("dotenv").config({ quiet: true });
  const url = new URL(process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089");
  const username = process.env.UC07_MYSQL_USER || process.env.DB_USERNAME || "root";
  const dbPassword = process.env.UC07_MYSQL_PASSWORD ?? process.env.DB_PASSWORD ?? "";
  if (url.protocol !== "http:" || url.hostname !== "127.0.0.1" || !url.port) {
    throw new Error("Configure a loopback backend URL");
  }

  Object.assign(process.env, {
    DB_HOST: "127.0.0.1",
    DB_PORT: "3306",
    DB_USERNAME: username,
    DB_PASSWORD: dbPassword,
    DB_DATABASE: schema,
    DB_CA: "",
    DB_SSL: "false",
    TYPEORM_SYNC: "false",
    JWT_ACCESS_SECRET: randomUUID(),
    JWT_REFRESH_SECRET: randomUUID(),
    QR_TICKET_SECRET: randomUUID(),
    PAYOS_CLIENT_ID: "local-e2e",
    PAYOS_API_KEY: "local-e2e",
    PAYOS_CHECKSUM_KEY: "local-e2e",
    // No payout channel: this run must never move money.
    PAYOS_PAYOUT_CLIENT_ID: "",
    PAYOS_PAYOUT_API_KEY: "",
    PAYOS_PAYOUT_CHECKSUM_KEY: "",
    UC02_FCM_ENABLED: "false",
    // The project .env may hold a real mailbox; this run must not use it.
    NODEMAILER_USER: "",
    NODEMAILER_PASS: "",
    SUPPORT_ZALO: "0900000000",
  });

  phase = "create schema";
  const { createConnection } = backendRequire("mysql2/promise");
  connection = await createConnection({
    host: "127.0.0.1",
    port: 3306,
    user: username,
    password: dbPassword,
    connectTimeout: 5000,
  });
  await connection.query("CREATE DATABASE " + schema);
  created = true;
  await connection.changeUser({ database: schema });

  phase = "run migrations";
  const { DataSource } = backendRequire("typeorm");
  const { cliDataSourceOptions } = backendRequire("./dist/data-source");
  migrations = await new DataSource({
    ...cliDataSourceOptions,
    migrations: ["dist/migrations/*.js"],
  }).initialize();
  await migrations.runMigrations();

  phase = "seed";
  const hash = await backendRequire("bcrypt").hash(password, 10);
  async function seedUser(label, role, phoneNumber) {
    const email = "e2e-uc07-mobile-" + label + "-" + tag + "@example.test";
    const [p] = await connection.execute(
      "INSERT INTO tb_user_profile (fullName, phoneNumber) VALUES (?, ?)",
      ["E2E " + label, phoneNumber],
    );
    const [u] = await connection.execute(
      "INSERT INTO tb_user_default (email, password, userRole, status, isEmailVerified, userProfileId) VALUES (?, ?, ?, 0, 1, ?)",
      [email, hash, role, p.insertId],
    );
    return { id: u.insertId, email };
  }

  const owner = await seedUser("owner", 1, "0901234567");
  const customer = await seedUser("customer", 2, "0912345678");
  const admin = await seedUser("admin", 0, "0923456789");
  const locked = await seedUser("locked", 2, "0934567890");
  const [lt] = await connection.execute(
    "INSERT INTO tb_location_type (name, typeUnit, code) VALUES ('Villa', 'phòng', 'VILLA')",
  );
  const [addr] = await connection.execute(
    "INSERT INTO tb_location_address (fullAddress, normalFullAddress, province, district, country, lat, lng) VALUES ('10 Test St', '10 test st', 'Hà Nội', 'Tây Hồ', 'Việt Nam', 21.05, 105.82)",
  );
  const [loc] = await connection.execute(
    "INSERT INTO tb_location (name, description, price, priceUnit, hourlyPrice, nightlyPrice, minHours, bufferMinutes, area, maxGuestCount, quantity, isActive, isLocked, ownerId, locationTypeId, locationAddressId) VALUES ('UC07 Mobile Villa', 'Test', 1000000, 'đêm', 200000, 1000000, 2, 30, 60, 4, 2, 1, 0, ?, ?, ?)",
    [owner.id, lt.insertId, addr.insertId],
  );
  await connection.execute(
    "INSERT INTO tb_location_type (name, typeUnit, code, isActive) VALUES ('UC07 Đã tắt', 'phòng', 'UC07OFF', 0)",
  );

  // Night stays check in at 14:00 in Vietnam: two days away is inside the
  // 72-hour contact window, thirty days away is outside it.
  const day = (offset) =>
    new Date(Date.now() + 7 * 3_600_000 + offset * 86_400_000)
      .toISOString()
      .slice(0, 10);

  async function seedBooking(bookingCode, status, from, paymentStatus, extra = {}) {
    const columns = {
      userId: customer.id,
      locationId: loc.insertId,
      bookingCode,
      bookingType: "NIGHTLY",
      startDate: day(from),
      endDate: day(from + 1),
      roomNumber: 1,
      status,
      totalAmount: 1000000,
      quotedDepositAmount: 150000,
      currency: "vnd",
      ...extra,
    };
    const names = Object.keys(columns);
    const [booking] = await connection.execute(
      `INSERT INTO tb_booking (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`,
      Object.values(columns),
    );
    const [payment] = await connection.execute(
      "INSERT INTO tb_payment (userId, bookingId, amount, status, paidAt) VALUES (?, ?, 150000, ?, UTC_TIMESTAMP())",
      [customer.id, booking.insertId, paymentStatus],
    );
    return { bookingId: booking.insertId, paymentId: payment.insertId };
  }

  async function seedRefund({ bookingId, paymentId }, status, adminNote) {
    await connection.execute(
      "INSERT INTO tb_refund_request (userId, bookingId, paymentId, totalAmount, refundAmount, cancellationFee, refundPercentage, bankName, accountNumber, accountHolder, status, adminNote) VALUES (?, ?, ?, 150000, 150000, 0, 100, '', '', '', ?, ?)",
      [customer.id, bookingId, paymentId, status, adminNote],
    );
  }

  // A finished stay, so the list also has a plain hourly booking.
  const past = new Date(Date.now() - 5 * 86_400_000);
  past.setUTCHours(7, 0, 0, 0);
  const sql = (date) => date.toISOString().slice(0, 19).replace("T", " ");
  await seedBooking(codes.hourly, 4, -5, 1, {
    bookingType: "HOURLY",
    endDate: day(-5),
    startTime: sql(past),
    endTime: sql(new Date(past.getTime() + 3 * 3_600_000)),
  });
  await seedBooking(codes.soon, 2, 2, 1);
  await seedBooking(codes.later, 2, 30, 1);
  const stuck = await seedBooking(codes.stuck, 3, 40, 5, {
    cancelledBy: owner.id,
    cancelReason: "Phòng gặp sự cố",
  });
  await seedRefund(stuck, "NEEDS_BANK_INFO", "Số tài khoản không tồn tại");
  const rejected = await seedBooking(codes.rejected, 3, 50, 5);
  await seedRefund(rejected, "REJECTED", "Đơn đã được hoàn trước đó");
  await seedBooking(codes.noShow, 6, -1, 1, {
    noShowState: "WAITING_GUEST",
    noShowBy: owner.id,
    noShowAt: new Date().toISOString().slice(0, 19).replace("T", " "),
  });

  phase = "boot nest";
  const { initializeTransactionalContext } = backendRequire("typeorm-transactional");
  initializeTransactionalContext();
  const { NestFactory } = backendRequire("@nestjs/core");
  const { ValidationPipe } = backendRequire("@nestjs/common");
  const { AppModule } = backendRequire("./dist/app.module");
  app = await NestFactory.create(AppModule, { logger: false });
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
  await app.listen(Number(url.port), "127.0.0.1");

  tell({ type: "ready", owner, customer, admin, locked, password, codes, locationId: loc.insertId });
}

process.on("message", (msg) => {
  if (msg === "stop") {
    void cleanup().then(
      () => tell({ type: "cleaned" }, () => process.exit(0)),
      () => tell({ type: "failed", phase: "cleanup" }, () => process.exit(1)),
    );
  }
});

start().catch((err) => {
  console.error(err);
  tell({ type: "failed", phase, code: err?.code }, () => {
    void cleanup().finally(() => process.exit(1));
  });
});
