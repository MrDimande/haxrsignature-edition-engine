export type NatanielAtaliaGiftCategory =
  | "electrodomesticos"
  | "mobiliario";

export interface NatanielAtaliaGiftCatalogItem {
  id: string;
  name: string;
  category: NatanielAtaliaGiftCategory;
  categoryLabel: string;
  totalQuantity: number;
}

export interface NatanielAtaliaPublicGiftItem
  extends NatanielAtaliaGiftCatalogItem {
  selectedQuantity: number;
  availableQuantity: number;
  status: "available" | "partial" | "sold_out";
}

export const NATANIEL_ATALIA_GIFT_CATEGORIES: ReadonlyArray<{
  id: NatanielAtaliaGiftCategory | "todas";
  label: string;
}> = [
  { id: "todas", label: "Todas as Categorias" },
  { id: "electrodomesticos", label: "Electrodomésticos" },
  { id: "mobiliario", label: "Mobiliário & Lar" },
];

/**
 * Catálogo oficial e exclusivo de Atália Mabessa & Nataniel Cossa.
 * Contém estritamente os 5 artigos oficiais fornecidos no briefing,
 * sem marcas, preços ou especificações inventadas, nem reservas anteriores.
 */
export const NATANIEL_ATALIA_GIFT_CATALOG: readonly NatanielAtaliaGiftCatalogItem[] = [
  {
    id: "na-guarda-fatos",
    name: "Guarda-fatos",
    category: "mobiliario",
    categoryLabel: "Mobiliário & Lar",
    totalQuantity: 1,
  },
  {
    id: "na-maquina-lavar-roupa",
    name: "Máquina de lavar roupa",
    category: "electrodomesticos",
    categoryLabel: "Electrodomésticos",
    totalQuantity: 1,
  },
  {
    id: "na-exaustor-cozinha",
    name: "Exaustor para cozinha",
    category: "electrodomesticos",
    categoryLabel: "Electrodomésticos",
    totalQuantity: 1,
  },
  {
    id: "na-sofa",
    name: "Sofá",
    category: "mobiliario",
    categoryLabel: "Mobiliário & Lar",
    totalQuantity: 1,
  },
  {
    id: "na-mesa-jantar",
    name: "Mesa de jantar",
    category: "mobiliario",
    categoryLabel: "Mobiliário & Lar",
    totalQuantity: 1,
  },
];

export function getNatanielAtaliaInitialPublicGifts(): NatanielAtaliaPublicGiftItem[] {
  return NATANIEL_ATALIA_GIFT_CATALOG.map((item) => ({
    ...item,
    selectedQuantity: 0,
    availableQuantity: item.totalQuantity,
    status: "available",
  }));
}
