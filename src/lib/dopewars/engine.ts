import { GameState, GameMessage, InventoryItem } from "./types";
import {
  BEERS,
  LOCATIONS,
  RANDOM_EVENTS,
  INITIAL_CASH,
  INITIAL_DEBT,
  DEBT_INTEREST_RATE,
  MAX_DAYS,
  INITIAL_MAX_INVENTORY,
  COAT_UPGRADE_COST,
} from "./data";

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generatePrices(): Record<string, Record<string, number>> {
  const prices: Record<string, Record<string, number>> = {};
  for (const loc of LOCATIONS) {
    prices[loc.id] = {};
    for (const beer of BEERS) {
      // Vary around base price with some randomness
      const variance = 0.4 + Math.random() * 1.2;
      let price = Math.round(beer.basePrice * variance);
      price = Math.max(beer.minPrice, Math.min(beer.maxPrice, price));
      prices[loc.id][beer.id] = price;
    }
  }
  return prices;
}

export function createInitialState(): GameState {
  return {
    day: 1,
    maxDays: MAX_DAYS,
    cash: INITIAL_CASH,
    debt: INITIAL_DEBT,
    debtInterestRate: DEBT_INTEREST_RATE,
    bank: 0,
    health: 100,
    maxHealth: 100,
    inventory: [],
    maxInventory: INITIAL_MAX_INVENTORY,
    currentLocation: LOCATIONS[0].id,
    prices: generatePrices(),
    messages: [
      {
        text: "Welcome to East Belfast, mucker! You've got 30 days to make your fortune trading beer across the neighbourhood. You owe Wee Sammy £50 and the interest is brutal. Buy low, sell high, and watch your back!",
        type: "info",
        day: 1,
      },
    ],
    gameOver: false,
    gameStarted: true,
    highScores: [],
  };
}

export function getCurrentInventoryCount(inventory: InventoryItem[]): number {
  return inventory.reduce((sum, item) => sum + item.quantity, 0);
}

export function buyBeer(
  state: GameState,
  beerId: string,
  quantity: number
): GameState {
  const price = state.prices[state.currentLocation][beerId];
  const totalCost = price * quantity;
  const currentCount = getCurrentInventoryCount(state.inventory);
  const beer = BEERS.find((b) => b.id === beerId)!;

  if (totalCost > state.cash) {
    return addMessage(state, `You don't have enough cash for that!`, "warning");
  }

  if (currentCount + quantity > state.maxInventory) {
    return addMessage(
      state,
      `Not enough space in your van! You can carry ${state.maxInventory - currentCount} more.`,
      "warning"
    );
  }

  const newInventory = [...state.inventory];
  const existingIndex = newInventory.findIndex((i) => i.beerId === beerId);

  if (existingIndex >= 0) {
    const existing = newInventory[existingIndex];
    const newAvg = Math.round(
      (existing.avgPurchasePrice * existing.quantity + totalCost) /
        (existing.quantity + quantity)
    );
    newInventory[existingIndex] = {
      ...existing,
      quantity: existing.quantity + quantity,
      avgPurchasePrice: newAvg,
    };
  } else {
    newInventory.push({
      beerId,
      quantity,
      avgPurchasePrice: price,
    });
  }

  return addMessage(
    { ...state, cash: state.cash - totalCost, inventory: newInventory },
    `Bought ${quantity}x ${beer.name} for £${totalCost}`,
    "success"
  );
}

export function sellBeer(
  state: GameState,
  beerId: string,
  quantity: number
): GameState {
  const price = state.prices[state.currentLocation][beerId];
  const totalRevenue = price * quantity;
  const beer = BEERS.find((b) => b.id === beerId)!;

  const existingIndex = state.inventory.findIndex((i) => i.beerId === beerId);
  if (existingIndex < 0 || state.inventory[existingIndex].quantity < quantity) {
    return addMessage(state, `You don't have enough ${beer.name}!`, "warning");
  }

  const newInventory = [...state.inventory];
  const existing = newInventory[existingIndex];
  const profit = totalRevenue - existing.avgPurchasePrice * quantity;

  if (existing.quantity === quantity) {
    newInventory.splice(existingIndex, 1);
  } else {
    newInventory[existingIndex] = {
      ...existing,
      quantity: existing.quantity - quantity,
    };
  }

  const profitStr =
    profit >= 0 ? `+£${profit} profit` : `-£${Math.abs(profit)} loss`;

  return addMessage(
    { ...state, cash: state.cash + totalRevenue, inventory: newInventory },
    `Sold ${quantity}x ${beer.name} for £${totalRevenue} (${profitStr})`,
    profit >= 0 ? "success" : "warning"
  );
}

export function travel(state: GameState, locationId: string): GameState {
  if (locationId === state.currentLocation) {
    return addMessage(state, "You're already here, ye muppet!", "warning");
  }

  const location = LOCATIONS.find((l) => l.id === locationId)!;

  // Generate new prices
  let newState: GameState = {
    ...state,
    currentLocation: locationId,
    day: state.day + 1,
    prices: generatePrices(),
  };

  // Apply debt interest
  if (newState.debt > 0) {
    const interest = Math.ceil(newState.debt * newState.debtInterestRate);
    newState = {
      ...newState,
      debt: newState.debt + interest,
    };
    newState = addMessage(
      newState,
      `Wee Sammy's interest: £${interest} added to your debt. You now owe £${newState.debt}.`,
      "danger"
    );
  }

  newState = addMessage(
    newState,
    `Day ${newState.day}: You arrived at ${location.name}. ${location.description}`,
    "info"
  );

  // Check for random events
  newState = processRandomEvents(newState);

  // Police encounter based on danger level
  newState = checkPoliceEncounter(newState, location.dangerLevel);

  // Check game over
  if (newState.day > newState.maxDays) {
    newState = { ...newState, gameOver: true };
    const finalScore = calculateScore(newState);
    newState = addMessage(
      newState,
      `Game Over! Your final score: £${finalScore}. ${getEndingMessage(finalScore)}`,
      "info"
    );
  }

  return newState;
}

function processRandomEvents(state: GameState): GameState {
  let newState = { ...state };
  const newPrices = { ...newState.prices };

  for (const event of RANDOM_EVENTS) {
    if (Math.random() > event.chance) continue;

    switch (event.effect) {
      case "price_spike": {
        const locId = newState.currentLocation;
        newPrices[locId] = { ...newPrices[locId] };
        for (const beer of BEERS) {
          newPrices[locId][beer.id] = Math.min(
            beer.maxPrice,
            Math.round(newPrices[locId][beer.id] * event.multiplier)
          );
        }
        const loc = LOCATIONS.find((l) => l.id === locId)!;
        newState = addMessage(
          newState,
          event.message.replace("{location}", loc.name),
          "event"
        );
        break;
      }
      case "price_drop": {
        const locId = newState.currentLocation;
        newPrices[locId] = { ...newPrices[locId] };
        for (const beer of BEERS) {
          newPrices[locId][beer.id] = Math.max(
            beer.minPrice,
            Math.round(newPrices[locId][beer.id] * event.multiplier)
          );
        }
        const loc = LOCATIONS.find((l) => l.id === locId)!;
        newState = addMessage(
          newState,
          event.message.replace("{location}", loc.name),
          "event"
        );
        break;
      }
      case "category_spike": {
        for (const locId of Object.keys(newPrices)) {
          newPrices[locId] = { ...newPrices[locId] };
          for (const beer of BEERS) {
            if (
              beer.category === event.beerCategory ||
              (event.beerCategory === "ipa" && beer.category === "craft")
            ) {
              newPrices[locId][beer.id] = Math.min(
                beer.maxPrice,
                Math.round(newPrices[locId][beer.id] * event.multiplier)
              );
            }
          }
        }
        newState = addMessage(newState, event.message, "event");
        break;
      }
      case "single_drop": {
        const randomBeer = BEERS[Math.floor(Math.random() * BEERS.length)];
        for (const locId of Object.keys(newPrices)) {
          newPrices[locId] = { ...newPrices[locId] };
          newPrices[locId][randomBeer.id] = Math.max(
            randomBeer.minPrice,
            Math.round(newPrices[locId][randomBeer.id] * event.multiplier)
          );
        }
        newState = addMessage(
          newState,
          event.message.replace("{beer}", randomBeer.name),
          "event"
        );
        break;
      }
      case "all_drop": {
        for (const locId of Object.keys(newPrices)) {
          newPrices[locId] = { ...newPrices[locId] };
          for (const beer of BEERS) {
            newPrices[locId][beer.id] = Math.max(
              beer.minPrice,
              Math.round(newPrices[locId][beer.id] * event.multiplier)
            );
          }
        }
        newState = addMessage(newState, event.message, "event");
        break;
      }
      case "all_spike": {
        for (const locId of Object.keys(newPrices)) {
          newPrices[locId] = { ...newPrices[locId] };
          for (const beer of BEERS) {
            newPrices[locId][beer.id] = Math.min(
              beer.maxPrice,
              Math.round(newPrices[locId][beer.id] * event.multiplier)
            );
          }
        }
        newState = addMessage(newState, event.message, "event");
        break;
      }
      case "bonus_cash": {
        newState = {
          ...newState,
          cash: newState.cash + event.multiplier,
        };
        newState = addMessage(newState, event.message, "success");
        break;
      }
      case "lose_cash": {
        const lost = Math.round(newState.cash * event.multiplier);
        newState = {
          ...newState,
          cash: newState.cash - lost,
          health: Math.max(0, newState.health - 10),
        };
        newState = addMessage(
          newState,
          `${event.message} Lost £${lost} and took a beating.`,
          "danger"
        );
        break;
      }
      case "lose_stock": {
        if (newState.inventory.length > 0) {
          const newInventory = newState.inventory
            .map((item) => ({
              ...item,
              quantity: Math.max(
                1,
                Math.round(item.quantity * (1 - event.multiplier))
              ),
            }))
            .filter((item) => item.quantity > 0);
          newState = { ...newState, inventory: newInventory };
          newState = addMessage(newState, event.message, "danger");
        }
        break;
      }
      case "upgrade_capacity": {
        if (newState.cash >= COAT_UPGRADE_COST) {
          newState = {
            ...newState,
            cash: newState.cash - COAT_UPGRADE_COST,
            maxInventory: newState.maxInventory + event.multiplier,
          };
          newState = addMessage(
            newState,
            `${event.message} Van upgraded! Capacity now: ${newState.maxInventory}`,
            "success"
          );
        } else {
          newState = addMessage(
            newState,
            "Big Davy offered you a bigger van for £50 but you couldn't afford it!",
            "warning"
          );
        }
        break;
      }
    }
  }

  return { ...newState, prices: newPrices };
}

function checkPoliceEncounter(
  state: GameState,
  dangerLevel: number
): GameState {
  const encounterChance = dangerLevel * 0.05;
  if (Math.random() > encounterChance) return state;

  const inventoryCount = getCurrentInventoryCount(state.inventory);
  if (inventoryCount === 0) {
    return addMessage(
      state,
      "The PSNI stopped you for a chat, but you had nothing on you. They let you go with a dirty look.",
      "warning"
    );
  }

  // Chance to run vs get caught
  const runChance = 0.5;
  if (Math.random() < runChance) {
    return addMessage(
      state,
      "The PSNI spotted you but you legged it down an entry! Lost them near the chippy.",
      "warning"
    );
  }

  // Got caught - lose some inventory and cash
  const confiscatedItems = state.inventory.filter(() => Math.random() < 0.4);
  if (confiscatedItems.length === 0) {
    return addMessage(
      state,
      "The PSNI searched your van but missed the good stuff. Lucky escape!",
      "warning"
    );
  }

  const fine = Math.round(state.cash * 0.1);
  const remainingInventory = state.inventory
    .map((item) => {
      const confiscated = confiscatedItems.find(
        (c) => c.beerId === item.beerId
      );
      if (confiscated) {
        const lost = Math.ceil(item.quantity * 0.5);
        return { ...item, quantity: item.quantity - lost };
      }
      return item;
    })
    .filter((item) => item.quantity > 0);

  return addMessage(
    {
      ...state,
      cash: state.cash - fine,
      inventory: remainingInventory,
      health: Math.max(0, state.health - 5),
    },
    `The PSNI caught you! Confiscated some stock and fined you £${fine}. Watch yourself!`,
    "danger"
  );
}

export function repayDebt(state: GameState, amount: number): GameState {
  if (amount > state.cash) {
    return addMessage(
      state,
      "You don't have enough cash for that!",
      "warning"
    );
  }
  if (amount > state.debt) {
    amount = state.debt;
  }
  const newState = {
    ...state,
    cash: state.cash - amount,
    debt: state.debt - amount,
  };
  if (newState.debt <= 0) {
    return addMessage(
      newState,
      `Paid off your debt to Wee Sammy! He says you're sound.`,
      "success"
    );
  }
  return addMessage(
    newState,
    `Paid £${amount} off your debt. You still owe Wee Sammy £${newState.debt}.`,
    "info"
  );
}

export function depositBank(state: GameState, amount: number): GameState {
  if (amount > state.cash) {
    return addMessage(
      state,
      "You don't have enough cash for that!",
      "warning"
    );
  }
  return addMessage(
    { ...state, cash: state.cash - amount, bank: state.bank + amount },
    `Deposited £${amount} in the bank. Safe and sound.`,
    "info"
  );
}

export function withdrawBank(state: GameState, amount: number): GameState {
  if (amount > state.bank) {
    return addMessage(
      state,
      "You don't have that much in the bank!",
      "warning"
    );
  }
  return addMessage(
    { ...state, cash: state.cash + amount, bank: state.bank - amount },
    `Withdrew £${amount} from the bank.`,
    "info"
  );
}

export function calculateScore(state: GameState): number {
  const inventoryValue = state.inventory.reduce((sum, item) => {
    const beer = BEERS.find((b) => b.id === item.beerId)!;
    return sum + beer.basePrice * item.quantity;
  }, 0);
  return state.cash + state.bank + inventoryValue - state.debt;
}

function getEndingMessage(score: number): string {
  if (score < 0) return "You're in the hole, mucker. Wee Sammy's boys are looking for you.";
  if (score < 100) return "Barely scraped by. Back to the day job for you.";
  if (score < 500) return "Not bad! You can afford a chippy supper and a taxi home.";
  if (score < 1000) return "Decent run! You're the talk of the Newtownards Road.";
  if (score < 2000) return "Class act! You're East Belfast's finest beer merchant.";
  if (score < 5000) return "Legendary! They'll name a mural after you on the Albertbridge Road.";
  return "ABSOLUTE UNIT! You own East Belfast. Wee Sammy works for YOU now.";
}

function addMessage(
  state: GameState,
  text: string,
  type: GameMessage["type"]
): GameState {
  return {
    ...state,
    messages: [...state.messages, { text, type, day: state.day }],
  };
}

export function getLocationById(id: string) {
  return LOCATIONS.find((l) => l.id === id)!;
}

export function getBeerById(id: string) {
  return BEERS.find((b) => b.id === id)!;
}
