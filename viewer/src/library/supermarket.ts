import { act, freeExplore, keys, need } from "./common";
import type { SceneManifest } from "./types";

const AISLE = keys("aisle|category|section");
const PRODUCTS = keys("pack|product|cereal|pasta|coffee|soap|detergent|water|crisp|yoghurt|rice|egg|bran|fruit|produce|item|box|can|bottle");
const PRICE = keys("price|pricetag|price tag|ticket|offer|clearance");
const CHECKOUT = keys("checkout|till|register|scanner|payment|beacon|pos|lane");
const GUIDE = keys("sign|signboard|category|aisle");
const CARTS = keys("trolley|cart|basket");

export const supermarket: SceneManifest = {
  id: "supermarket", title: "Supermarket",
  description: "Shelving aisles, products, freezers and checkout lanes.",
  standIn: { kind: "glb", file: "scene08_supermarket_named.glb" },
  drivable: { match: keys("trolley|cart"), label: "trolley" },
  activities: [
    act("find_product", "Find a product", "walk", {
      primary: [GUIDE],
      secondary: [PRODUCTS, PRICE],
      needs: [need("products", PRODUCTS), need("aisle signs or labels", keys("aisle|category|sign|label"))],
      objective: "Read the aisle signs and walk to a product.",
    }),
    act("compare", "Compare products", "walk", {
      primary: [PRICE, keys("card|tab|label")],
      secondary: [PRODUCTS],
      needs: [need("price labels", PRICE), need("product packaging", PRODUCTS)],
      objective: "Compare packaging and price labels side by side.",
    }),
    act("shop", "Shop for items", "walk", {
      primary: [PRODUCTS],
      secondary: [CARTS, PRICE],
      needs: [need("products", PRODUCTS)], movers: keys("trolley|cart|scrubber|shopper"),
      objective: "Press E on products to put them in your cart.",
    }),
    act("checkout", "Checkout", "walk", {
      primary: [CHECKOUT],
      secondary: [GUIDE, CARTS],
      needs: [need("a checkout", CHECKOUT)],
      objective: "Find an open lane by its status lamps and check the scanner and payment display.",
    }),
    freeExplore(),
  ],
  interaction: { items: { match: keys("pack|product|item"), effect: "collect", counter: "items in cart" }, cycleLamps: keys("lamp|beacon") },
};
