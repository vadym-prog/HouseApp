export const SERVICE_CATEGORY_OPTIONS = [
  { value: "plumbing", label: "Сантехніка" },
  { value: "electric", label: "Електрика" },
  { value: "lawn", label: "Газон та догляд за ділянкою" },
  { value: "garden", label: "Сад та обрізка дерев" },
  { value: "furniture", label: "Збирання та ремонт меблів" },
  { value: "repair", label: "Дрібний побутовий ремонт" },
] as const;

export const getCategoryLabel = (category?: string): string => {
  const found = SERVICE_CATEGORY_OPTIONS.find((c) => c.value === category);
  return found ? found.label : category || "Загальні роботи";
};
