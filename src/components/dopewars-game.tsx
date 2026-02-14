"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { GameState } from "@/lib/dopewars/types";
import {
  createInitialState,
  buyBeer,
  sellBeer,
  travel,
  repayDebt,
  depositBank,
  withdrawBank,
  calculateScore,
  getCurrentInventoryCount,
  getBeerById,
} from "@/lib/dopewars/engine";
import { BEERS, LOCATIONS } from "@/lib/dopewars/data";

type Tab = "market" | "inventory" | "travel" | "bank";

export function DopeWarsGame() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("market");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [bankAmount, setBankAmount] = useState<number>(0);
  const [debtAmount, setDebtAmount] = useState<number>(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [gameState?.messages.length, scrollToBottom]);

  function startGame() {
    setGameState(createInitialState());
    setActiveTab("market");
    setQuantities({});
  }

  function handleBuy(beerId: string) {
    if (!gameState) return;
    const qty = quantities[beerId] || 1;
    setGameState(buyBeer(gameState, beerId, qty));
  }

  function handleSell(beerId: string) {
    if (!gameState) return;
    const qty = quantities[beerId] || 1;
    setGameState(sellBeer(gameState, beerId, qty));
  }

  function handleTravel(locationId: string) {
    if (!gameState) return;
    setGameState(travel(gameState, locationId));
    setActiveTab("market");
    setQuantities({});
  }

  function handleRepayDebt() {
    if (!gameState) return;
    setGameState(repayDebt(gameState, debtAmount));
    setDebtAmount(0);
  }

  function handleDeposit() {
    if (!gameState) return;
    setGameState(depositBank(gameState, bankAmount));
    setBankAmount(0);
  }

  function handleWithdraw() {
    if (!gameState) return;
    setGameState(withdrawBank(gameState, bankAmount));
    setBankAmount(0);
  }

  function setQuantity(beerId: string, value: number) {
    setQuantities((prev) => ({ ...prev, [beerId]: Math.max(1, value) }));
  }

  // Title screen
  if (!gameState || !gameState.gameStarted) {
    return <TitleScreen onStart={startGame} />;
  }

  // Game over screen
  if (gameState.gameOver) {
    return (
      <GameOverScreen
        state={gameState}
        onRestart={startGame}
      />
    );
  }

  const currentLocation = LOCATIONS.find(
    (l) => l.id === gameState.currentLocation
  )!;
  const currentPrices = gameState.prices[gameState.currentLocation];
  const inventoryCount = getCurrentInventoryCount(gameState.inventory);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* Stats Bar */}
      <div className="bg-gray-900 text-white rounded-xl p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Day</span>
            <span className="font-bold text-amber-400">
              {gameState.day}/{gameState.maxDays}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Cash</span>
            <span className="font-bold text-green-400">£{gameState.cash}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Bank</span>
            <span className="font-bold text-blue-400">£{gameState.bank}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Debt</span>
            <span className="font-bold text-red-400">£{gameState.debt}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Van</span>
            <span className="font-bold text-purple-400">
              {inventoryCount}/{gameState.maxInventory}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Health</span>
            <div className="w-20 h-3 bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  gameState.health > 60
                    ? "bg-green-500"
                    : gameState.health > 30
                      ? "bg-yellow-500"
                      : "bg-red-500"
                }`}
                style={{ width: `${gameState.health}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-400 text-sm">Score</span>
            <span className="font-bold text-amber-300">
              £{calculateScore(gameState)}
            </span>
          </div>
        </div>
        <div className="mt-2 text-center">
          <span className="text-amber-400 font-semibold">
            {currentLocation.name}
          </span>
          <span className="text-gray-400 text-sm ml-2">
            {currentLocation.description}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Panel */}
        <div className="lg:col-span-2">
          {/* Tabs */}
          <div className="flex gap-1 mb-4">
            {(
              [
                { id: "market", label: "Market" },
                { id: "inventory", label: `Inventory (${inventoryCount})` },
                { id: "travel", label: "Travel" },
                { id: "bank", label: "Bank & Debt" },
              ] as { id: Tab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? "bg-amber-600 text-white"
                    : "bg-gray-200 text-gray-700 hover:bg-gray-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {activeTab === "market" && (
              <MarketPanel
                prices={currentPrices}
                cash={gameState.cash}
                inventory={gameState.inventory}
                quantities={quantities}
                onQuantityChange={setQuantity}
                onBuy={handleBuy}
                onSell={handleSell}
                maxInventory={gameState.maxInventory}
                currentInventoryCount={inventoryCount}
              />
            )}
            {activeTab === "inventory" && (
              <InventoryPanel
                inventory={gameState.inventory}
                currentPrices={currentPrices}
              />
            )}
            {activeTab === "travel" && (
              <TravelPanel
                currentLocation={gameState.currentLocation}
                onTravel={handleTravel}
              />
            )}
            {activeTab === "bank" && (
              <BankPanel
                cash={gameState.cash}
                bank={gameState.bank}
                debt={gameState.debt}
                bankAmount={bankAmount}
                debtAmount={debtAmount}
                onBankAmountChange={setBankAmount}
                onDebtAmountChange={setDebtAmount}
                onDeposit={handleDeposit}
                onWithdraw={handleWithdraw}
                onRepay={handleRepayDebt}
              />
            )}
          </div>
        </div>

        {/* Messages Panel */}
        <div className="lg:col-span-1">
          <div className="bg-gray-900 rounded-xl p-4 h-[500px] overflow-y-auto">
            <h3 className="text-amber-400 font-bold mb-3 text-sm uppercase tracking-wider">
              News Feed
            </h3>
            <div className="space-y-2">
              {gameState.messages
                .slice(-20)
                .map((msg, i) => (
                  <div
                    key={i}
                    className={`text-sm p-2 rounded-lg ${
                      msg.type === "danger"
                        ? "bg-red-900/40 text-red-300"
                        : msg.type === "warning"
                          ? "bg-yellow-900/40 text-yellow-300"
                          : msg.type === "success"
                            ? "bg-green-900/40 text-green-300"
                            : msg.type === "event"
                              ? "bg-purple-900/40 text-purple-300"
                              : "bg-gray-800 text-gray-300"
                    }`}
                  >
                    <span className="text-gray-500 text-xs mr-1">
                      [Day {msg.day}]
                    </span>
                    {msg.text}
                  </div>
                ))}
              <div ref={messagesEndRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ──

function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="text-center max-w-lg mx-auto px-4">
        <div className="mb-8">
          <div className="text-6xl mb-4">🍺</div>
          <h1 className="text-5xl font-black text-gray-900 mb-2">
            BEER WARS
          </h1>
          <h2 className="text-2xl font-bold text-amber-600">East Belfast</h2>
        </div>

        <div className="bg-gray-900 text-gray-300 rounded-xl p-6 mb-8 text-left text-sm space-y-3">
          <p>
            You&apos;ve got <span className="text-amber-400 font-bold">30 days</span> to
            make your fortune trading beer across East Belfast.
          </p>
          <p>
            You start with <span className="text-green-400 font-bold">£100</span> and
            owe Wee Sammy <span className="text-red-400 font-bold">£50</span> at
            8% daily interest.
          </p>
          <p>
            Buy low, sell high, dodge the peelers, and become the ultimate
            beer baron of the east.
          </p>

          <div className="border-t border-gray-700 pt-3 mt-3">
            <p className="text-gray-400 text-xs">
              Inspired by the classic DopeWars. No actual dodgy dealings — just beer, craic, and capitalism.
            </p>
          </div>
        </div>

        <button
          onClick={onStart}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-lg px-10 py-4 rounded-xl transition-colors shadow-lg hover:shadow-xl"
        >
          Start Game
        </button>
      </div>
    </div>
  );
}

function GameOverScreen({
  state,
  onRestart,
}: {
  state: GameState;
  onRestart: () => void;
}) {
  const score = calculateScore(state);

  return (
    <div className="min-h-[80vh] flex items-center justify-center">
      <div className="text-center max-w-lg mx-auto px-4">
        <div className="text-6xl mb-4">{score >= 1000 ? "🏆" : score >= 0 ? "🍺" : "💀"}</div>
        <h1 className="text-4xl font-black text-gray-900 mb-2">GAME OVER</h1>

        <div className="bg-gray-900 text-white rounded-xl p-6 mb-6">
          <div className="text-5xl font-black text-amber-400 mb-4">
            £{score}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm mb-4">
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="text-gray-400">Cash</div>
              <div className="text-green-400 font-bold">£{state.cash}</div>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="text-gray-400">Bank</div>
              <div className="text-blue-400 font-bold">£{state.bank}</div>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="text-gray-400">Debt</div>
              <div className="text-red-400 font-bold">£{state.debt}</div>
            </div>
            <div className="bg-gray-800 rounded-lg p-3">
              <div className="text-gray-400">Health</div>
              <div className="text-yellow-400 font-bold">
                {state.health}%
              </div>
            </div>
          </div>

          <p className="text-gray-300 text-sm italic">
            {score < 0
              ? "You're in the hole, mucker. Wee Sammy's boys are looking for you."
              : score < 100
                ? "Barely scraped by. Back to the day job for you."
                : score < 500
                  ? "Not bad! You can afford a chippy supper and a taxi home."
                  : score < 1000
                    ? "Decent run! You're the talk of the Newtownards Road."
                    : score < 2000
                      ? "Class act! You're East Belfast's finest beer merchant."
                      : score < 5000
                        ? "Legendary! They'll name a mural after you on the Albertbridge Road."
                        : "ABSOLUTE UNIT! You own East Belfast. Wee Sammy works for YOU now."}
          </p>
        </div>

        <button
          onClick={onRestart}
          className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-lg px-10 py-4 rounded-xl transition-colors"
        >
          Play Again
        </button>
      </div>
    </div>
  );
}

function MarketPanel({
  prices,
  cash,
  inventory,
  quantities,
  onQuantityChange,
  onBuy,
  onSell,
  maxInventory,
  currentInventoryCount,
}: {
  prices: Record<string, number>;
  cash: number;
  inventory: GameState["inventory"];
  quantities: Record<string, number>;
  onQuantityChange: (beerId: string, value: number) => void;
  onBuy: (beerId: string) => void;
  onSell: (beerId: string) => void;
  maxInventory: number;
  currentInventoryCount: number;
}) {
  const spaceLeft = maxInventory - currentInventoryCount;

  return (
    <div className="divide-y divide-gray-100">
      <div className="bg-gray-50 px-4 py-3 flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Local Market</h3>
        <span className="text-sm text-gray-500">
          Cash: <span className="text-green-600 font-semibold">£{cash}</span>
          {" · "}
          Space: <span className="text-purple-600 font-semibold">{spaceLeft}</span>
        </span>
      </div>
      {BEERS.map((beer) => {
        const price = prices[beer.id];
        const owned = inventory.find((i) => i.beerId === beer.id);
        const qty = quantities[beer.id] || 1;
        const maxAffordable = Math.floor(cash / price);
        const maxBuyable = Math.min(maxAffordable, spaceLeft);
        const categoryColors: Record<string, string> = {
          lager: "bg-yellow-100 text-yellow-800",
          stout: "bg-gray-800 text-gray-100",
          ale: "bg-red-100 text-red-800",
          ipa: "bg-orange-100 text-orange-800",
          craft: "bg-blue-100 text-blue-800",
        };

        return (
          <div key={beer.id} className="px-4 py-3 hover:bg-gray-50">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900 text-sm">
                    {beer.name}
                  </span>
                  <span
                    className={`text-xs px-1.5 py-0.5 rounded ${categoryColors[beer.category]}`}
                  >
                    {beer.category}
                  </span>
                  {owned && (
                    <span className="text-xs text-purple-600 font-medium">
                      (own: {owned.quantity})
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {beer.description}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className="text-right mr-2">
                  <div className="text-lg font-bold text-gray-900">
                    £{price}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onQuantityChange(beer.id, qty - 1)}
                    className="w-7 h-7 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-sm"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    value={qty}
                    onChange={(e) =>
                      onQuantityChange(beer.id, parseInt(e.target.value) || 1)
                    }
                    className="w-12 h-7 text-center text-sm border border-gray-300 rounded"
                    min={1}
                  />
                  <button
                    onClick={() => onQuantityChange(beer.id, qty + 1)}
                    className="w-7 h-7 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-sm"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => onBuy(beer.id)}
                  disabled={maxBuyable < qty}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 hover:bg-green-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Buy
                </button>
                <button
                  onClick={() => onSell(beer.id)}
                  disabled={!owned || owned.quantity < qty}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Sell
                </button>
                {maxBuyable > 0 && (
                  <button
                    onClick={() => {
                      onQuantityChange(beer.id, maxBuyable);
                    }}
                    className="px-2 py-1.5 rounded-lg text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors"
                    title={`Max you can buy: ${maxBuyable}`}
                  >
                    Max
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function InventoryPanel({
  inventory,
  currentPrices,
}: {
  inventory: GameState["inventory"];
  currentPrices: Record<string, number>;
}) {
  if (inventory.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        <div className="text-4xl mb-2">📦</div>
        <p>Your van is empty. Hit the market!</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      <div className="bg-gray-50 px-4 py-3">
        <h3 className="font-bold text-gray-900">Your Stock</h3>
      </div>
      {inventory.map((item) => {
        const beer = getBeerById(item.beerId);
        const currentPrice = currentPrices[item.beerId];
        const priceDiff = currentPrice - item.avgPurchasePrice;
        const totalValue = currentPrice * item.quantity;

        return (
          <div key={item.beerId} className="px-4 py-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-gray-900">
                  {beer.name}
                </span>
                <span className="text-sm text-gray-500 ml-2">
                  x{item.quantity}
                </span>
              </div>
              <div className="text-right">
                <div className="text-sm">
                  <span className="text-gray-500">Avg cost:</span>{" "}
                  <span className="font-medium">£{item.avgPurchasePrice}</span>
                  {" → "}
                  <span className="text-gray-500">Market:</span>{" "}
                  <span
                    className={`font-bold ${priceDiff >= 0 ? "text-green-600" : "text-red-600"}`}
                  >
                    £{currentPrice}
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  Value: £{totalValue}{" "}
                  <span
                    className={
                      priceDiff >= 0 ? "text-green-600" : "text-red-600"
                    }
                  >
                    ({priceDiff >= 0 ? "+" : ""}
                    {priceDiff * item.quantity})
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TravelPanel({
  currentLocation,
  onTravel,
}: {
  currentLocation: string;
  onTravel: (locationId: string) => void;
}) {
  return (
    <div className="divide-y divide-gray-100">
      <div className="bg-gray-50 px-4 py-3">
        <h3 className="font-bold text-gray-900">
          Travel{" "}
          <span className="text-sm text-gray-500 font-normal">
            (uses 1 day)
          </span>
        </h3>
      </div>
      {LOCATIONS.map((loc) => {
        const isCurrent = loc.id === currentLocation;
        const dangerStars = "■".repeat(loc.dangerLevel) +
          "□".repeat(5 - loc.dangerLevel);

        return (
          <button
            key={loc.id}
            onClick={() => onTravel(loc.id)}
            disabled={isCurrent}
            className={`w-full px-4 py-3 text-left transition-colors ${
              isCurrent
                ? "bg-amber-50 cursor-default"
                : "hover:bg-gray-50 cursor-pointer"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <span
                  className={`font-semibold ${isCurrent ? "text-amber-600" : "text-gray-900"}`}
                >
                  {loc.name}
                  {isCurrent && (
                    <span className="text-xs ml-2 text-amber-500">
                      (You are here)
                    </span>
                  )}
                </span>
                <p className="text-xs text-gray-500">{loc.description}</p>
              </div>
              <div className="text-right flex-shrink-0 ml-4">
                <div className="text-xs text-gray-500">Risk</div>
                <div
                  className={`text-xs font-mono ${
                    loc.dangerLevel >= 4
                      ? "text-red-500"
                      : loc.dangerLevel >= 3
                        ? "text-yellow-600"
                        : "text-green-600"
                  }`}
                >
                  {dangerStars}
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function BankPanel({
  cash,
  bank,
  debt,
  bankAmount,
  debtAmount,
  onBankAmountChange,
  onDebtAmountChange,
  onDeposit,
  onWithdraw,
  onRepay,
}: {
  cash: number;
  bank: number;
  debt: number;
  bankAmount: number;
  debtAmount: number;
  onBankAmountChange: (v: number) => void;
  onDebtAmountChange: (v: number) => void;
  onDeposit: () => void;
  onWithdraw: () => void;
  onRepay: () => void;
}) {
  return (
    <div className="p-6 space-y-6">
      {/* Bank */}
      <div>
        <h3 className="font-bold text-gray-900 mb-3">
          Bank Account{" "}
          <span className="text-blue-600 font-normal">£{bank}</span>
        </h3>
        <p className="text-sm text-gray-500 mb-3">
          Keep your cash safe from the hoods. Money in the bank can&apos;t be stolen.
        </p>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">£</span>
          <input
            type="number"
            value={bankAmount || ""}
            onChange={(e) => onBankAmountChange(parseInt(e.target.value) || 0)}
            className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm"
            placeholder="Amount"
            min={0}
          />
          <button
            onClick={onDeposit}
            disabled={bankAmount <= 0 || bankAmount > cash}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 transition-colors"
          >
            Deposit
          </button>
          <button
            onClick={onWithdraw}
            disabled={bankAmount <= 0 || bankAmount > bank}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 transition-colors"
          >
            Withdraw
          </button>
          <button
            onClick={() => onBankAmountChange(cash)}
            className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-xs transition-colors"
          >
            All In
          </button>
        </div>
      </div>

      {/* Debt */}
      <div className="border-t border-gray-200 pt-6">
        <h3 className="font-bold text-gray-900 mb-3">
          Debt to Wee Sammy{" "}
          <span className="text-red-600 font-normal">£{debt}</span>
        </h3>
        {debt > 0 ? (
          <>
            <p className="text-sm text-gray-500 mb-3">
              8% interest per day. Pay it off before it eats you alive!
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">£</span>
              <input
                type="number"
                value={debtAmount || ""}
                onChange={(e) =>
                  onDebtAmountChange(parseInt(e.target.value) || 0)
                }
                className="w-24 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                placeholder="Amount"
                min={0}
              />
              <button
                onClick={onRepay}
                disabled={debtAmount <= 0 || debtAmount > cash}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium disabled:opacity-40 transition-colors"
              >
                Pay Debt
              </button>
              <button
                onClick={() => onDebtAmountChange(Math.min(debt, cash))}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-xs transition-colors"
              >
                Pay Max
              </button>
            </div>
          </>
        ) : (
          <p className="text-green-600 font-medium">
            You&apos;re debt free! Wee Sammy says you&apos;re sound.
          </p>
        )}
      </div>
    </div>
  );
}
