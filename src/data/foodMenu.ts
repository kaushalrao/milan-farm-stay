import { CONTACTS } from "@/config/site";
import rawMenuData from "./foodMenu.json";

export type MenuItem = {
  name: string;
  description?: string;
  price: number;
  serves: number;
  minOrder?: number;
};

export type MenuCategory = {
  [category: string]: MenuItem[];
};

export const MENU_DATA: MenuCategory = rawMenuData;

export const CATEGORIES = Object.keys(MENU_DATA);
export const VENDOR_PHONE_NUMBER = CONTACTS.prasadFood.whatsappNumber;
