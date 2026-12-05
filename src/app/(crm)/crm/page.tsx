import { isCrmAuthenticated } from "@/lib/crm/auth";
import { productsUk } from "@/lib/products-uk";
import { CrmApp, type CatalogQuickItem } from "@/components/crm/crm-app";

export const dynamic = "force-dynamic";

export default async function CrmPage() {
  const authenticated = await isCrmAuthenticated();

  const catalogItems: CatalogQuickItem[] = productsUk.flatMap((p) => {
    const clean = p.name.replace(/«|»/g, "").trim();
    if (p.variants?.length) {
      return p.variants.map((v) => ({
        id: `${p.id}::${v.id}`,
        label: `${clean} (${v.label})`,
        price: v.price,
      }));
    }
    return [
      {
        id: p.id,
        label: clean,
        price: p.price,
      },
    ];
  });

  return (
    <CrmApp
      initialAuthenticated={authenticated}
      geminiEnabled={Boolean(process.env.GEMINI_API_KEY?.trim())}
      catalogItems={catalogItems}
    />
  );
}
