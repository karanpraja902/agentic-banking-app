import React, { useState } from 'react';
import { ArrowRight, Check, AlertCircle } from 'lucide-react';
import type { Account, Transaction } from '../types/banking';

type NewAccountResponse = {
  account_name?: string;
  name?: string;
};

type ExternalTransferDetails = {
  name: string;
  account_number: string;
  routing_number: string;
  bank_name: string;
};

type TransferRequest = Pick<Transaction, 'amount' | 'type' | 'description' | 'category'>;

interface TransferProps {
  accounts: Account[];
  onTransactionComplete: (
    transaction: TransferRequest,
    fromAccountName: string,
    toAccountName?: string,
    externalDetails?: ExternalTransferDetails
  ) => Promise<void>;
  onAccountCreate: (accountData: { account_type: 'checking' | 'savings', name: string, balance: number }) => Promise<NewAccountResponse>;
}

const Transfer: React.FC<TransferProps> = ({ accounts, onTransactionComplete, onAccountCreate }) => {
  const [transferType, setTransferType] = useState<'internal' | 'external'>('internal');
  const [fromAccount, setFromAccount] = useState('');
  const [toAccount, setToAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  
  // State for creating a new account
  const [isCreatingNewAccount, setIsCreatingNewAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState<'checking' | 'savings'>('checking');
  
  const [externalRecipient, setExternalRecipient] = useState({
    name: '',
    accountNumber: '',
    routingNumber: '',
    bankName: ''
  });

  const handleTransfer = async () => {
    const fromAcc = accounts.find(acc => acc.id === fromAccount);
    const transferAmount = parseFloat(amount);
    if (!fromAcc || !Number.isFinite(transferAmount) || transferAmount <= 0) return;
    if (transferAmount > fromAcc.balance) {
      setLocalError('Insufficient funds for this transfer.');
      return;
    }

    setIsProcessing(true);
    setLocalError(null);

    try {
        let toAccName: string | undefined = undefined;
        let externalDetails: ExternalTransferDetails | undefined = undefined;

        if (isCreatingNewAccount && newAccountName) {
            const newAccountResponse = await onAccountCreate({
                name: newAccountName,
                account_type: newAccountType,
                balance: 0
            });
            toAccName = newAccountResponse.name ?? newAccountResponse.account_name;
        } else if (transferType === 'internal') {
            const toAcc = accounts.find(acc => acc.id === toAccount);
            toAccName = toAcc?.name;
        } else {
            externalDetails = {
                name: externalRecipient.name,
                account_number: externalRecipient.accountNumber,
                routing_number: externalRecipient.routingNumber,
                bank_name: externalRecipient.bankName
            };
        }

        const newTransactionData = {
            amount: transferAmount,
            type: 'transfer' as const,
            description: description || (transferType === 'internal' ? 'Internal Transfer' : `Transfer to ${externalRecipient.name}`),
            category: 'Transfer',
        };
        
        await onTransactionComplete(newTransactionData, fromAcc.name, toAccName, externalDetails);
        
        setShowConfirmation(true);
        setTimeout(() => {
            setShowConfirmation(false);
            setFromAccount('');
            setToAccount('');
            setAmount('');
            setDescription('');
            setIsCreatingNewAccount(false);
            setNewAccountName('');
            setExternalRecipient({ name: '', accountNumber: '', routingNumber: '', bankName: '' });
        }, 3000);

    } catch (error) {
        console.error("Transfer failed:", error);
        setLocalError(error instanceof Error ? error.message : 'Transfer failed. Please try again.');
    } finally {
        setIsProcessing(false);
    }
  };

  const selectedFromAccount = accounts.find(acc => acc.id === fromAccount);
  const selectedToAccount = accounts.find(acc => acc.id === toAccount);
  const transferAmount = parseFloat(amount) || 0;
  const externalTransferReady = Boolean(
    externalRecipient.name &&
    externalRecipient.accountNumber &&
    externalRecipient.routingNumber &&
    externalRecipient.bankName
  );
  const canSubmit = Boolean(
    fromAccount &&
    transferAmount > 0 &&
    (!selectedFromAccount || transferAmount <= selectedFromAccount.balance) &&
    (
      (transferType === 'internal' && (toAccount || (isCreatingNewAccount && newAccountName))) ||
      (transferType === 'external' && externalTransferReady)
    )
  );

  if (showConfirmation) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Transfer Successful!</h2>
        <p className="text-gray-600">${transferAmount.toLocaleString()} has been transferred.</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Transfer Money</h2>
        {localError && (
            <div className="mb-6 flex items-center rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mr-2 h-4 w-4" />
                {localError}
            </div>
        )}
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
                <div className="grid grid-cols-2 rounded-lg bg-gray-100 p-1">
                    <button
                      type="button"
                      onClick={() => setTransferType('internal')}
                      className={`rounded-md px-4 py-2 text-sm font-medium ${transferType === 'internal' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600'}`}
                    >
                      Internal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferType('external');
                        setIsCreatingNewAccount(false);
                      }}
                      className={`rounded-md px-4 py-2 text-sm font-medium ${transferType === 'external' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-600'}`}
                    >
                      External
                    </button>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">From Account</label>
                    <select value={fromAccount} onChange={(e) => setFromAccount(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                        <option value="">Select account...</option>
                        {accounts.map((account) => (
                            <option key={account.id} value={account.id}>
                                {account.name} - ${account.balance.toLocaleString()}
                            </option>
                        ))}
                    </select>
                </div>

                {transferType === 'internal' ? (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">To Account</label>
                        <div className="space-y-4">
                            <select value={toAccount} onChange={(e) => setToAccount(e.target.value)} disabled={isCreatingNewAccount} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100">
                                <option value="">Select an existing account...</option>
                                {accounts.filter(acc => acc.id !== fromAccount).map((account) => (
                                    <option key={account.id} value={account.id}>{account.name}</option>
                                ))}
                            </select>
                            
                            <div className="relative flex items-start">
                                <div className="flex items-center h-5">
                                    <input id="new-account-checkbox" type="checkbox" checked={isCreatingNewAccount} onChange={(e) => setIsCreatingNewAccount(e.target.checked)} className="focus:ring-blue-500 h-4 w-4 text-blue-600 border-gray-300 rounded" />
                                </div>
                                <div className="ml-3 text-sm">
                                    <label htmlFor="new-account-checkbox" className="font-medium text-gray-700">Create a new account for this transfer</label>
                                </div>
                            </div>

                            {isCreatingNewAccount && (
                                <div className="p-4 border rounded-lg space-y-3 bg-blue-50">
                                    <input type="text" value={newAccountName} onChange={e => setNewAccountName(e.target.value)} placeholder="New Account Name" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                                    <select value={newAccountType} onChange={e => setNewAccountType(e.target.value as 'checking' | 'savings')} className="w-full px-3 py-2 border border-gray-300 rounded-md">
                                        <option value="checking">Checking</option>
                                        <option value="savings">Savings</option>
                                    </select>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
                        <label className="block text-sm font-medium text-gray-700">External Recipient</label>
                        <input type="text" value={externalRecipient.name} onChange={e => setExternalRecipient(prev => ({ ...prev, name: e.target.value }))} placeholder="Recipient name" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                        <input type="text" value={externalRecipient.bankName} onChange={e => setExternalRecipient(prev => ({ ...prev, bankName: e.target.value }))} placeholder="Bank name" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                        <input type="text" value={externalRecipient.accountNumber} onChange={e => setExternalRecipient(prev => ({ ...prev, accountNumber: e.target.value }))} placeholder="Account number" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                        <input type="text" value={externalRecipient.routingNumber} onChange={e => setExternalRecipient(prev => ({ ...prev, routingNumber: e.target.value }))} placeholder="Routing number" className="w-full px-3 py-2 border border-gray-300 rounded-md" />
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Amount</label>
                    <div className="relative">
                        <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full pl-8 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0.00" />
                    </div>
                    {selectedFromAccount && transferAmount > selectedFromAccount.balance && (
                        <p className="mt-1 text-sm text-red-600 flex items-center"><AlertCircle className="h-4 w-4 mr-1"/>Insufficient funds</p>
                    )}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Optional memo" />
                </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Transfer Summary</h3>
                <div className="space-y-4">
                    {selectedFromAccount && (
                        <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                           <p>From: {selectedFromAccount.name}</p> <span className="text-red-600">-${transferAmount.toLocaleString()}</span>
                        </div>
                    )}
                    <div className="flex justify-center"><ArrowRight className="h-6 w-6 text-gray-400" /></div>
                    {isCreatingNewAccount && newAccountName && (
                         <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                            <p>To New Account: {newAccountName}</p> <span className="text-green-600">+${transferAmount.toLocaleString()}</span>
                         </div>
                    )}
                    {!isCreatingNewAccount && selectedToAccount && (
                        <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                             <p>To: {selectedToAccount.name}</p> <span className="text-green-600">+${transferAmount.toLocaleString()}</span>
                        </div>
                    )}
                    {transferType === 'external' && externalRecipient.name && (
                        <div className="flex items-center justify-between p-4 bg-white rounded-lg">
                             <p>To: {externalRecipient.name}</p> <span className="text-green-600">+${transferAmount.toLocaleString()}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>

        <div className="mt-8 flex justify-center">
            <button onClick={handleTransfer} disabled={isProcessing || !canSubmit} className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center">
                {isProcessing ? 'Processing...' : 'Complete Transfer'}
            </button>
        </div>
      </div>
    </div>
  );
};

export default Transfer;
