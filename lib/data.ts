import { CATEGORIES } from "@/convex/lib/constants";

export { CATEGORIES, type Category } from "@/convex/lib/constants";

// Get category by ID
export const getCategoryById = (id: string) => {
  return CATEGORIES.find((cat) => cat.id === id);
};

// Get category label by ID
export const getCategoryLabel = (id: string) => {
  const category = getCategoryById(id);
  return category ? category.label : id;
};

// Get category icon by ID
export const getCategoryIcon = (id: string) => {
  const category = getCategoryById(id);
  return category ? category.icon : "📅";
};
