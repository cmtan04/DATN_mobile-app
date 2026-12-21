import React, { useRef, useEffect, useState, useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { MapCoordinates, MapMarkerItem, WebViewMapMessage } from "../types";
import { theme } from "@/app/theme";

export interface LeafletMapViewProps {
  center: MapCoordinates;
  radiusKm: number;
  markers: MapMarkerItem[];
  selectedLocationId: number | null;
  onSelectMarker: (locationId: number) => void;
  onPressMapCoordinate: (coords: MapCoordinates) => void;
}

const buildLeafletHtml = (
  initialCenter: MapCoordinates,
  initialRadiusKm: number
): string => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body, #map { width: 100%; height: 100%; background: #eae8e1; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .leaflet-control-attribution { display: none !important; }
    
    /* Marker Tâm Tìm Kiếm */
    .center-pin {
      position: relative;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .center-pin-dot {
      width: 14px;
      height: 14px;
      border-radius: 7px;
      background: #18181b;
      border: 2.5px solid #ffffff;
      box-shadow: 0 2px 6px rgba(11, 61, 107, 0.45);
      z-index: 2;
    }
    .center-pin-pulse {
      position: absolute;
      width: 28px;
      height: 28px;
      border-radius: 14px;
      background: rgba(11, 61, 107, 0.25);
      animation: pulseAnim 2s infinite ease-out;
      z-index: 1;
    }
    @keyframes pulseAnim {
      0% { transform: scale(0.6); opacity: 0.9; }
      100% { transform: scale(1.8); opacity: 0; }
    }

    /* Custom Price Pill Marker */
    .price-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 5px 10px;
      border-radius: 999px;
      background: #ffffff;
      color: #18181b;
      font-weight: 800;
      font-size: 12px;
      white-space: nowrap;
      border: 1.5px solid rgba(11, 61, 107, 0.18);
      box-shadow: 0 3px 10px rgba(15, 25, 35, 0.18);
      transition: transform 0.18s ease, background-color 0.18s ease;
    }
    .price-pill--selected {
      background: #18181b;
      color: #ffffff;
      border: 2px solid #e11d48;
      transform: scale(1.15);
      box-shadow: 0 6px 16px rgba(11, 61, 107, 0.38);
      z-index: 999 !important;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var currentCenter = [${initialCenter.lat}, ${initialCenter.lng}];
    var currentRadiusKm = ${initialRadiusKm};

    var map = L.map('map', {
      zoomControl: false,
      attributionControl: false
    }).setView(currentCenter, 13);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    }).addTo(map);

    var centerIcon = L.divIcon({
      className: '',
      html: '<div class="center-pin"><div class="center-pin-pulse"></div><div class="center-pin-dot"></div></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });

    var centerMarker = L.marker(currentCenter, { icon: centerIcon, interactive: false }).addTo(map);

    var radiusCircle = L.circle(currentCenter, {
      radius: currentRadiusKm * 1000,
      color: '#18181b',
      weight: 1.5,
      fillColor: '#18181b',
      fillOpacity: 0.08,
      interactive: false
    }).addTo(map);

    var markersLayer = L.layerGroup().addTo(map);

    function postToNative(payload) {
      var msg = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      }
    }

    map.on('click', function(e) {
      postToNative({
        type: 'MAP_CLICK',
        lat: e.latlng.lat,
        lng: e.latlng.lng
      });
    });

    function getZoomForRadius(rKm) {
      if (rKm <= 2) return 14;
      if (rKm <= 5) return 13;
      if (rKm <= 10) return 12;
      if (rKm <= 20) return 11;
      return 10;
    }

    window.updateMapState = function(state) {
      if (!state) return;

      var centerChanged =
        Math.abs(state.center.lat - currentCenter[0]) > 0.0001 ||
        Math.abs(state.center.lng - currentCenter[1]) > 0.0001;
      var radiusChanged = Math.abs(state.radiusKm - currentRadiusKm) > 0.01;

      currentCenter = [state.center.lat, state.center.lng];
      currentRadiusKm = state.radiusKm;

      centerMarker.setLatLng(currentCenter);
      radiusCircle.setLatLng(currentCenter);
      radiusCircle.setRadius(currentRadiusKm * 1000);

      if (centerChanged || radiusChanged) {
        map.flyTo(currentCenter, getZoomForRadius(currentRadiusKm), {
          duration: 0.6
        });
      }

      markersLayer.clearLayers();

      var list = state.markers || [];
      list.forEach(function(item) {
        var isSelected = state.selectedLocationId === item.id;
        var pillClass = isSelected ? 'price-pill price-pill--selected' : 'price-pill';
        var icon = L.divIcon({
          className: '',
          html: '<div class="' + pillClass + '">' + item.shortPrice + '</div>',
          iconSize: [64, 28],
          iconAnchor: [32, 14]
        });

        var marker = L.marker([item.lat, item.lng], {
          icon: icon,
          zIndexOffset: isSelected ? 1000 : 100
        });

        marker.on('click', function(ev) {
          L.DomEvent.stopPropagation(ev);
          postToNative({
            type: 'MARKER_PRESS',
            locationId: item.id
          });
        });

        markersLayer.addLayer(marker);
      });
    };

    setTimeout(function() {
      postToNative({ type: 'MAP_READY' });
    }, 150);
  </script>
</body>
</html>
`;

export const LeafletMapView: React.FC<LeafletMapViewProps> = ({
  center,
  radiusKm,
  markers,
  selectedLocationId,
  onSelectMarker,
  onPressMapCoordinate,
}) => {
  const webViewRef = useRef<WebView>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  // Chỉ khởi tạo HTML 1 lần, các cập nhật sau đi qua injectJavaScript
  const htmlSource = useMemo(
    () => buildLeafletHtml(center, radiusKm),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (!isMapReady || !webViewRef.current) return;

    const payload = JSON.stringify({
      center,
      radiusKm,
      markers,
      selectedLocationId,
    });

    webViewRef.current.injectJavaScript(
      `if (window.updateMapState) { window.updateMapState(${payload}); } true;`
    );
  }, [isMapReady, center, radiusKm, markers, selectedLocationId]);

  const handleMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data) as WebViewMapMessage;
      if (data.type === "MAP_READY") {
        setIsMapReady(true);
      } else if (data.type === "MARKER_PRESS") {
        onSelectMarker(data.locationId);
      } else if (data.type === "MAP_CLICK") {
        onPressMapCoordinate({ lat: data.lat, lng: data.lng });
      }
    } catch {
      // Ignore malformed webview messages
    }
  };

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html: htmlSource }}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.muted,
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
