import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, TrendingUp, Store, DollarSign, BarChart3 } from "lucide-react";
import { APP_TITLE, getLoginUrl } from "@/const";
import { useLocation } from "wouter";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="animate-spin w-8 h-8" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 text-white">
        <div className="text-center space-y-6 max-w-md">
          <h1 className="text-4xl font-bold">Eaglers Economy</h1>
          <p className="text-lg text-slate-300">Virtual Stock Market & Business Simulation for Schools</p>
          <p className="text-slate-400">Learn about investing, entrepreneurship, and financial management in a safe, virtual environment.</p>
          <Button size="lg" onClick={() => window.location.href = getLoginUrl()} className="w-full">
            Sign In to Start Trading
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">Eaglers Economy</h1>
          </div>
          <div className="text-sm text-slate-600">Welcome, {user?.name}</div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Bank Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">50,000 Eaglers</div>
              <p className="text-xs text-slate-500 mt-1">Checking Account</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Portfolio Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">0 Eaglers</div>
              <p className="text-xs text-slate-500 mt-1">No holdings yet</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <Store className="w-4 h-4" />
                Businesses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">0</div>
              <p className="text-xs text-slate-500 mt-1">Active businesses</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-slate-600 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                Net Worth
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">50,000 Eaglers</div>
              <p className="text-xs text-slate-500 mt-1">Total assets</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button variant="outline" className="w-full justify-start" onClick={() => setLocation("/bank")}>
                Bank Account
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={() => setLocation("/stocks")}>
                Trade Stocks
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={() => setLocation("/marketplace")}>
                Browse Marketplace
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={() => setLocation("/business")}>
                Create Business
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Getting Started</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="font-medium text-slate-900">1. Fund Your Account</p>
                <p className="text-slate-600">Start with 50,000 Eaglers</p>
              </div>
              <div>
                <p className="font-medium text-slate-900">2. Trade Stocks</p>
                <p className="text-slate-600">Buy and sell real stocks</p>
              </div>
              <div>
                <p className="font-medium text-slate-900">3. Start a Business</p>
                <p className="text-slate-600">Sell products to others</p>
              </div>
              <div>
                <p className="font-medium text-slate-900">4. Compete</p>
                <p className="text-slate-600">Check the leaderboard</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
