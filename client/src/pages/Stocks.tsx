import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, TrendingUp, TrendingDown } from "lucide-react";
import { useLocation } from "wouter";

export default function Stocks() {
  const [, setLocation] = useLocation();
  const { data: stocks, isLoading: stocksLoading } = trpc.stocks.getAll.useQuery();
  const { data: portfolio, isLoading: portfolioLoading } = trpc.stocks.getPortfolio.useQuery();
  const [selectedStock, setSelectedStock] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("");
  const [action, setAction] = useState<"buy" | "sell" | null>(null);

  const buyMutation = trpc.stocks.buy.useMutation();
  const sellMutation = trpc.stocks.sell.useMutation();

  const handleBuy = async () => {
    if (!selectedStock || !quantity) return;
    try {
      await buyMutation.mutateAsync({
        stockId: selectedStock,
        quantity: parseInt(quantity),
        checkingAccountId: 1, // TODO: Get actual account ID
      });
      setQuantity("");
      setAction(null);
    } catch (error) {
      console.error("Buy failed:", error);
    }
  };

  const handleSell = async () => {
    if (!selectedStock || !quantity) return;
    try {
      await sellMutation.mutateAsync({
        stockId: selectedStock,
        quantity: parseInt(quantity),
        checkingAccountId: 1, // TODO: Get actual account ID
      });
      setQuantity("");
      setAction(null);
    } catch (error) {
      console.error("Sell failed:", error);
    }
  };

  if (stocksLoading || portfolioLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => setLocation("/")}>&larr;</Button>
            <h1 className="text-2xl font-bold text-slate-900">Stock Market</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Available Stocks</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {stocks?.map((stock) => (
                    <div
                      key={stock.id}
                      className={`p-4 border rounded-lg cursor-pointer transition ${
                        selectedStock === stock.id
                          ? "border-blue-500 bg-blue-50"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                      onClick={() => setSelectedStock(stock.id)}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-bold text-slate-900">{stock.symbol}</p>
                          <p className="text-sm text-slate-600">{stock.companyName}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-slate-900">${(stock.currentPrice / 100).toFixed(2)}</p>
                          <p className="text-xs text-slate-500">Volume: {stock.volume}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {selectedStock && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Trade</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Action</label>
                    <div className="flex gap-2">
                      <Button
                        variant={action === "buy" ? "default" : "outline"}
                        size="sm"
                        className="flex-1"
                        onClick={() => setAction("buy")}
                      >
                        <TrendingUp className="w-4 h-4 mr-1" />
                        Buy
                      </Button>
                      <Button
                        variant={action === "sell" ? "default" : "outline"}
                        size="sm"
                        className="flex-1"
                        onClick={() => setAction("sell")}
                      >
                        <TrendingDown className="w-4 h-4 mr-1" />
                        Sell
                      </Button>
                    </div>
                  </div>

                  {action && (
                    <>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Quantity</label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                        />
                      </div>
                      <Button
                        className="w-full"
                        onClick={action === "buy" ? handleBuy : handleSell}
                        disabled={!quantity || buyMutation.isPending || sellMutation.isPending}
                      >
                        {buyMutation.isPending || sellMutation.isPending ? (
                          <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        ) : null}
                        {action === "buy" ? "Buy" : "Sell"}
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Portfolio</CardTitle>
              </CardHeader>
              <CardContent>
                {portfolio && portfolio.length > 0 ? (
                  <div className="space-y-2">
                    {portfolio.map((holding) => (
                      <div key={holding.id} className="p-2 border rounded text-sm">
                        <p className="font-medium">{holding.stock?.symbol}</p>
                        <p className="text-slate-600">{holding.quantity} shares</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">No holdings yet</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
