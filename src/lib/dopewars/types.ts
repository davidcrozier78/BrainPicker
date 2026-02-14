export interface Beer {
  id: string;
  name: string;
  basePrice: number;
  minPrice: number;
  maxPrice: number;
  description: string;
  category: "lager" | "stout" | "ale" | "ipa" | "craft";
}

export interface Location {
  id: string;
  name: string;
  description: string;
  dangerLevel: number; // 1-5, affects police encounter rate
}

export interface GameEvent {
  id: string;
  message: string;
  effect: (state: GameState) => GameState;
}

export interface InventoryItem {
  beerId: string;
  quantity: number;
  avgPurchasePrice: number;
}

export interface GameState {
  day: number;
  maxDays: number;
  cash: number;
  debt: number;
  debtInterestRate: number;
  bank: number;
  health: number;
  maxHealth: number;
  inventory: InventoryItem[];
  maxInventory: number;
  currentLocation: string;
  prices: Record<string, Record<string, number>>; // locationId -> beerId -> price
  messages: GameMessage[];
  gameOver: boolean;
  gameStarted: boolean;
  highScores: HighScore[];
}

export interface GameMessage {
  text: string;
  type: "info" | "warning" | "danger" | "success" | "event";
  day: number;
}

export interface HighScore {
  name: string;
  score: number;
  date: string;
}
