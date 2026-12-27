import StorefrontClient from "@/components/StorefrontClient";
import { getStoreData } from "@/lib/data";

export const dynamic = "force-dynamic";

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
