export interface HeadScript {
  id: string;
  name: string;
  script: string;
  position: 'head' | 'body_end';
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Slider {
  id: string;
  title: string;
  subtitle: string;
  image_url: string;
  image_alt?: string;
  button_text: string;
  button_link: string;
  sort_order: number;
  is_active: boolean;
  meta_title?: string;
  og_image_url?: string;
  created_at: string;
}

export interface Page {
  id: string;
  title: string;
  slug: string;
  content: string;
  meta_description: string;
  meta_title?: string;
  meta_keywords?: string;
  og_image_url?: string;
  canonical_url?: string;
  focus_keyword?: string;
  structured_data?: Record<string, unknown> | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  short_description: string;
  icon_name: string;
  image_url: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  og_image_url?: string;
  canonical_url?: string;
  focus_keyword?: string;
  faqs?: { question: string; answer: string }[];
}

export interface SiteSetting {
  id: string;
  key: string;
  value: string;
  created_at: string;
  updated_at: string;
}

export interface Resource {
  id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  file_type: string;
  public_url: string;
  description: string;
  category: string;
  uploaded_by: string;
  created_at: string;
}

export interface StockItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  quantity: number;
  min_quantity: number;
  unit: string;
  unit_cost: number;
  location: string;
  supplier: string;
  brand: string;
  colour: string;
  size: string;
  notes: string;
  is_active: boolean;
  last_restocked: string | null;
  created_at: string;
  updated_at: string;
}

export interface PFCategory {
  id: string;
  group_code: string;
  group_desc: string;
  cat_code: string;
  cat_desc: string;
  created_at: string;
}

export interface PFModel {
  id: string;
  model_code: string;
  model_name: string;
  ext_description: string;
  brand: string;
  main_image: string;
  category_group_code: string;
  category_cat_code: string;
  category_group_desc: string;
  category_cat_desc: string;
  item_count: number;
  raw_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface PFItem {
  id: string;
  item_code: string;
  model_id: string;
  model_code: string;
  color_code: string;
  color_desc: string;
  color_hex: string;
  color_group: string;
  material: string;
  country_of_origin: string;
  images: string[];
  created_at: string;
}

export interface PFSyncLog {
  id: string;
  synced_at: string;
  models_count: number;
  items_count: number;
  categories_count: number;
  status: string;
  error_message: string;
  created_at: string;
}
