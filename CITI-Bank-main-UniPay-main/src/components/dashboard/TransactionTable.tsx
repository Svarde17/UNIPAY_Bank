import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Download } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { db, auth } from '../../firebase/firebaseConfig';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';

interface Transaction {
  id: string;
  date: string;
  description: string;
  merchant?: string;
  merchantName?: string;
  category: string;
  status: string;
  amount: number;
}

interface TransactionTableProps {
  transactions?: Transaction[];
  onViewDetails?: (transaction: Transaction) => void;
}

const TransactionTable: React.FC<TransactionTableProps> = ({ transactions = [], onViewDetails }) => {
  if (!transactions || transactions.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No transactions found.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-20">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transactions.map((transaction) => (
            <TableRow
              key={transaction.id}
              className="cursor-pointer hover:bg-gray-50"
              onClick={() => onViewDetails && onViewDetails(transaction)}
            >
              <TableCell className="font-medium whitespace-nowrap">
                {new Date(transaction.date).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <div>{transaction.description}</div>
                <div className="text-sm text-gray-500">{transaction.merchant || transaction.merchantName}</div>
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="bg-gray-50">
                  {transaction.category}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge
                  className={`${
                    transaction.status === 'Completed'
                      ? 'bg-green-100 text-green-800 hover:bg-green-100'
                      : transaction.status === 'Pending'
                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100'
                      : 'bg-green-100 text-green-800 hover:bg-green-100'
                  }`}
                >
                  {transaction.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  {transaction.amount > 0 ? (
                    <ArrowDown className="text-green-600" size={16} />
                  ) : (
                    <ArrowUp className="text-red-600" size={16} />
                  )}
                  <span
                    className={`${
                      transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                    } font-medium`}
                  >
                    ₹{Math.abs(transaction.amount).toFixed(2)}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={async (e) => {
                      e.stopPropagation();
                      try {
                        const jsPDF = (await import('jspdf')).default;
                        const doc = new jsPDF();
                        doc.text('Transaction Receipt', 20, 20);
                        doc.text(`Amount: ₹${Math.abs(transaction.amount)}`, 20, 40);
                        doc.text(`Date: ${new Date(transaction.date).toLocaleDateString()}`, 20, 60);
                        doc.save(`receipt-${transaction.id}.pdf`);
                      } catch (error) {
                        alert('PDF download failed');
                      }
                    }}
                    title="Download Receipt"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewDetails && onViewDetails(transaction);
                    }}
                    title="View Details"
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default TransactionTable;
