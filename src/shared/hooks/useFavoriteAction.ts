import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  InfiniteData,
  QueryKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { RootStackParamList } from "@/app/navigation/types";
import {
  LOCATION_CATALOG_KEYS,
  locationCatalog,
} from "@/shared/api/locationCatalog";
import { useAuthStore } from "@/shared/stores/authStore";
import {
  GetLocationsResponse,
  LocationDetail,
  LocationListItem,
} from "@/shared/types/location";
import { extractApiErrorMessage } from "@/shared/utils/apiError";
import { Alert } from "@/shared/components/AppDialog";

const toggleItemList = (
  items: LocationListItem[],
  locationId: number
): LocationListItem[] =>
  items.map((item) =>
    item.id === locationId ? { ...item, isFavourite: !item.isFavourite } : item
  );

const updateLocationCacheData = (oldData: unknown, locationId: number): unknown => {
  if (!oldData || typeof oldData !== "object") {
    return oldData;
  }

  // InfiniteQuery<GetLocationsResponse>
  if ("pages" in oldData && Array.isArray((oldData as InfiniteData<GetLocationsResponse>).pages)) {
    const infinite = oldData as InfiniteData<GetLocationsResponse>;
    return {
      ...infinite,
      pages: infinite.pages.map((page) => ({
        ...page,
        data: Array.isArray(page.data)
          ? toggleItemList(page.data, locationId)
          : page.data,
      })),
    };
  }

  // Standard list query GetLocationsResponse
  if ("data" in oldData && Array.isArray((oldData as GetLocationsResponse).data)) {
    const listResp = oldData as GetLocationsResponse;
    return {
      ...listResp,
      data: toggleItemList(listResp.data, locationId),
    };
  }

  // Detail query LocationDetail
  if (
    "id" in oldData &&
    (oldData as LocationDetail).id === locationId &&
    "isFavourite" in oldData
  ) {
    const detail = oldData as LocationDetail;
    return {
      ...detail,
      isFavourite: !detail.isFavourite,
    };
  }

  return oldData;
};

interface FavoriteMutationContext {
  previousEntries: Array<[QueryKey, unknown]>;
}

export const useFavoriteAction = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (locationId: number) =>
      locationCatalog.toggleFavorite(locationId),
    onMutate: async (locationId: number): Promise<FavoriteMutationContext> => {
      await queryClient.cancelQueries({ queryKey: LOCATION_CATALOG_KEYS.all });
      await queryClient.cancelQueries({ queryKey: ["map", "nearby"] });

      const previousEntries: Array<[QueryKey, unknown]> = [
        ...queryClient.getQueriesData({ queryKey: LOCATION_CATALOG_KEYS.all }),
        ...queryClient.getQueriesData({ queryKey: ["map", "nearby"] }),
      ];

      queryClient.setQueriesData(
        { queryKey: LOCATION_CATALOG_KEYS.all },
        (oldData) => updateLocationCacheData(oldData, locationId)
      );
      queryClient.setQueriesData(
        { queryKey: ["map", "nearby"] },
        (oldData) => updateLocationCacheData(oldData, locationId)
      );

      return { previousEntries };
    },
    onError: (error, _locationId, context) => {
      if (context?.previousEntries) {
        for (const [key, data] of context.previousEntries) {
          queryClient.setQueryData(key, data);
        }
      }
      Alert.alert(
        "Lỗi",
        extractApiErrorMessage(
          error,
          "Không thể cập nhật trạng thái yêu thích lúc này."
        )
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: LOCATION_CATALOG_KEYS.all,
      });
      void queryClient.invalidateQueries({ queryKey: ["map", "nearby"] });
    },
  });

  const toggleFavorite = (locationId: number) => {
    if (!isAuthenticated) {
      Alert.alert(
        "Yêu cầu đăng nhập",
        "Vui lòng đăng nhập để lưu địa điểm yêu thích."
      );
      navigation.navigate("Auth", { screen: "SignIn" });
      return;
    }

    mutation.mutate(locationId);
  };

  return {
    toggleFavorite,
    isPending: mutation.isPending,
  };
};
