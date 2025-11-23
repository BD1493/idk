import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { useLocation } from "wouter";

export default function Bank() {
  const [, setLocation] = useLocation();
  const { data: accounts, isLoading } = trpc.bank.getAccounts.useQuery();
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [action, setAction] = useState<"deposit" | "withdraw" | null>(null);
  const [amount, setAmount] = useState("");

  const depositMutation = trpc.bank.deposit.useMutation();
  const withdrawMutation = trpc.bank.withdraw.useMutation();

  const handleDeposit = async () => {
    if (!selectedAccount || !amount) return;
    try {
      await depositMutation.mutateAsync({
        accountId: selectedAccount,
        amount: Math.floor(parseFloat(amount) * 100),
      });
      setAmount("");
      setAction(null);
    } catch (error) {
      console.error("Deposit failed:", error);
    }
  };

  const handleWithdraw = async () => {
    if (!selectedAccount || !amount) return;
    try {
      await withdrawMutation.mutateAsync({
        accountId: selectedAccount,
        amount: Math.floor(parseFloat(amount) * 100),
      });
      setAmount("");
      setAction(null);
    } catch (error) {
      console.error("Withdrawal failed:", error);
    }
  };

  if (isLoading) {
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
            <h1 className="text-2xl font-bold text-slate-900">Bank</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Your Accounts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {accounts?.map((account) => (
                  <div
                    key={account.id}
                    className={`p-4 border rounded-lg cursor-pointer transition ${
                      selectedAccount === account.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                    onClick={() => setSelectedAccount(account.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-slate-900">{account.accountName}</p>
                        <p className="text-sm text-slate-500 capitalize">{account.accountType}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-slate-900">{account.balanceDisplay} Eaglers</p>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            {selectedAccount && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Transaction</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-slate-700">Action</label>
                      <div className="flex gap-2">
                        <Button
                          variant={action === "deposit" ? "default" : "outline"}
                          size="sm"
                          className="flex-1"
                          onClick={() => setAction("deposit")}
                        >
                          <ArrowDownLeft className="w-4 h-4 mr-1" />
                          Deposit
                        </Button>
                        <Button
                          variant={action === "withdraw" ? "default" : "outline"}
                          size="sm"
                          className="flex-1"
                          onClick={() => setAction("withdraw")}
                        >
                          <ArrowUpRight className="w-4 h-4 mr-1" />
                          Withdraw
                        </Button>
                      </div>
                    </div>

                    {action && (
                      <>
                        <div className="space-y-2">
                          <label className="text-sm font-medium text-slate-700">Amount (Eaglers)</label>
                          <Input
                            type="number"
                            placeholder="0.00"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </div>
                        <Button
                          className="w-full"
                          onClick={action === "deposit" ? handleDeposit : handleWithdraw}
                          disabled={!amount || depositMutation.isPending || withdrawMutation.isPending}
                        >
                          {depositMutation.isPending || withdrawMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          ) : null}
                          {action === "deposit" ? "Deposit" : "Withdraw"}
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {!selectedAccount && (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-sm text-slate-600 text-center">Select an account to manage</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
