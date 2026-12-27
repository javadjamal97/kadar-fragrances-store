import StorefrontClient from "@/components/StorefrontClient";
import { getStoreData } from "@/lib/data";

// Cache storefront at the Mumbai edge for 60s and revalidate immediately via /api/revalidate on admin edits
export const revalidate = 60;

export default async function HomePage() {
  const { settings, products, categories, families } = await getStoreData();

  return (
    <StorefrontClient
      settings={settings}
      products={products}
      categories={categories}
      families={families}
    />
  );
}
