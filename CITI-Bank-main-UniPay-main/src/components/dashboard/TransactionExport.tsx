import React from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Transaction } from '@/types/transaction';

interface TransactionExportProps {
  transactions: Transaction[];
}

const TransactionExport: React.FC<TransactionExportProps> = ({ transactions }) => {
  return (
    <>
      <button 
        onClick={() => {
          alert('Basic button works!');
          console.log('Basic button clicked');
        }}
        className="px-3 py-1 bg-blue-500 text-white rounded text-sm mr-2"
      >
        Test Button
      </button>
      
      <Button 
        variant="outline" 
        size="sm" 
        className="flex items-center gap-1"
        onClick={() => {
          alert('Export clicked! Transactions: ' + transactions.length);
          console.log('Export button clicked, transactions:', transactions.length);
        }}
      >
        <Download size={16} />
        <span>Export PDF</span>
      </Button>
    </>
  );
};

export default TransactionExport;
