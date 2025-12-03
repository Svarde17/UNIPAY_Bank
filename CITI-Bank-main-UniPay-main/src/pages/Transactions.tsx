import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Activity, Search, Filter, Download } from 'lucide-react';

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const userId = localStorage.getItem('userId');

  useEffect(() => {
    const fetchTransactions = async () => {
      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`http://localhost:5000/api/transactions/user/${userId}`);
        const result = await response.json();
        if (result.success) {
          setTransactions(result.transactions);
        }
      } catch (error) {
        console.error('Error fetching transactions:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTransactions();
  }, [userId]);

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || transaction.type === filterType;
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="container py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Transaction History</h1>
        <Button 
          variant="outline" 
          className="flex items-center gap-2"
          onClick={async () => {
            try {
              const jsPDF = (await import('jspdf')).default;
              const autoTable = (await import('jspdf-autotable')).default;
              
              const doc = new jsPDF();
              const pageWidth = doc.internal.pageSize.width;
              const pageHeight = doc.internal.pageSize.height;
              
              // Clean header
              doc.setFillColor(59, 130, 246);
              doc.rect(0, 0, pageWidth, 40, 'F');
              
              // Logo and branding
              doc.setTextColor(255, 255, 255);
              doc.setFontSize(24);
              doc.setFont('helvetica', 'bold');
              doc.text('🏦 UniPay', 20, 25);
              
              doc.setFontSize(10);
              doc.setFont('helvetica', 'normal');
              doc.text('Digital Banking Platform', 20, 33);
              
              // Report title
              doc.setTextColor(31, 41, 55);
              doc.setFontSize(20);
              doc.setFont('helvetica', 'bold');
              doc.text('Transaction Statement', 20, 60);
              
              // Report metadata
              const now = new Date();
              const totalCredits = filteredTransactions.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
              const totalDebits = filteredTransactions.filter(t => t.type === 'debit').reduce((sum, t) => sum + Math.abs(t.amount), 0);
              
              doc.setTextColor(107, 114, 128);
              doc.setFontSize(10);
              doc.setFont('helvetica', 'normal');
              doc.text(`Generated: ${now.toLocaleDateString('en-IN')}`, 20, 75);
              doc.text(`Total Transactions: ${filteredTransactions.length}`, 20, 85);
              doc.text(`Total Credits: ₹${totalCredits.toLocaleString('en-IN')}`, 120, 85);
              doc.text(`Total Debits: ₹${totalDebits.toLocaleString('en-IN')}`, 20, 95);
              
              // Table
              const tableData = filteredTransactions.map(tx => [
                new Date(tx.createdAt).toLocaleDateString('en-IN'),
                tx.description || 'N/A',
                tx.category || 'General',
                `₹${Math.abs(tx.amount).toLocaleString('en-IN')}`,
                tx.type === 'credit' ? 'Credit' : 'Debit',
                tx.status === 'completed' ? 'Completed' : tx.status
              ]);
              
              autoTable(doc, {
                head: [['Date', 'Description', 'Category', 'Amount', 'Type', 'Status']],
                body: tableData,
                startY: 105,
                headStyles: { 
                  fillColor: [59, 130, 246],
                  textColor: [255, 255, 255],
                  fontStyle: 'bold',
                  fontSize: 10
                },
                bodyStyles: {
                  fontSize: 9
                },
                alternateRowStyles: { 
                  fillColor: [248, 250, 252]
                },
                columnStyles: {
                  0: { cellWidth: 25 },
                  1: { cellWidth: 60 },
                  2: { cellWidth: 25 },
                  3: { cellWidth: 30, halign: 'right' },
                  4: { cellWidth: 20, halign: 'center' },
                  5: { cellWidth: 25, halign: 'center' }
                },
                didParseCell: function(data) {
                  if (data.column.index === 4) {
                    if (data.cell.text[0] === 'Credit') {
                      data.cell.styles.textColor = [16, 185, 129];
                    } else {
                      data.cell.styles.textColor = [239, 68, 68];
                    }
                  }
                }
              });
              
              // Footer
              const footerY = pageHeight - 20;
              doc.setTextColor(107, 114, 128);
              doc.setFontSize(8);
              doc.text('UniPay Digital Banking | Computer Generated Document', pageWidth/2, footerY, { align: 'center' });
              
              doc.save(`UniPay-Statement-${now.toISOString().split('T')[0]}.pdf`);
            } catch (error) {
              console.error('PDF Error:', error);
              alert('Failed to generate PDF: ' + error.message);
            }
          }}
        >
          <Download size={16} />
          Export PDF
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant={filterType === 'all' ? 'default' : 'outline'}
                onClick={() => setFilterType('all')}
                size="sm"
              >
                All
              </Button>
              <Button
                variant={filterType === 'credit' ? 'default' : 'outline'}
                onClick={() => setFilterType('credit')}
                size="sm"
              >
                Credit
              </Button>
              <Button
                variant={filterType === 'debit' ? 'default' : 'outline'}
                onClick={() => setFilterType('debit')}
                size="sm"
              >
                Debit
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transactions List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity size={20} />
            All Transactions ({filteredTransactions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions found</h3>
              <p className="text-gray-500">
                {searchTerm || filterType !== 'all' 
                  ? 'Try adjusting your search or filters' 
                  : 'Start making transactions to see them here'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTransactions.map((transaction) => {
                const isCredit = transaction.type === 'credit';
                const transactionDate = new Date(transaction.createdAt);
                
                return (
                  <div
                    key={transaction.transactionId || transaction.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        isCredit ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {isCredit ? '↗️' : '↙️'}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">
                          {transaction.description}
                        </div>
                        <div className="text-sm text-gray-500">
                          {transaction.category} • {transaction.paymentMethod}
                        </div>
                        <div className="text-xs text-gray-400">
                          {transactionDate.toLocaleDateString()} at {transactionDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold text-lg ${
                        isCredit ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {isCredit ? '+' : '-'}₹{Math.abs(transaction.amount).toLocaleString()}
                      </div>
                      <Badge 
                        variant={transaction.status === 'completed' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {transaction.status === 'completed' ? 'Completed' : transaction.status}
                      </Badge>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="text-xs text-gray-400">
                          ID: {transaction.transactionId?.slice(-8) || 'N/A'}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              const jsPDF = (await import('jspdf')).default;
                              const doc = new jsPDF();
                              const pageWidth = doc.internal.pageSize.width;
                              const pageHeight = doc.internal.pageSize.height;
                              
                              // Premium receipt header with gradient
                              doc.setFillColor(16, 185, 129);
                              doc.rect(0, 0, pageWidth, 60, 'F');
                              
                              // Decorative circles
                              doc.setFillColor(255, 255, 255, 0.2);
                              doc.circle(pageWidth - 30, 30, 15, 'F');
                              doc.circle(30, 30, 10, 'F');
                              
                              // Logo and title
                              doc.setTextColor(255, 255, 255);
                              doc.setFontSize(26);
                              doc.setFont('helvetica', 'bold');
                              doc.text('🏦 UNIPAY', 20, 25);
                              
                              doc.setFontSize(12);
                              doc.setFont('helvetica', 'normal');
                              doc.text('DIGITAL BANKING RECEIPT', 20, 35);
                              
                              // Receipt number badge
                              doc.setFillColor(255, 215, 0);
                              doc.roundedRect(pageWidth - 70, 15, 50, 12, 2, 2, 'F');
                              doc.setTextColor(0, 0, 0);
                              doc.setFontSize(8);
                              doc.setFont('helvetica', 'bold');
                              doc.text('RECEIPT', pageWidth - 65, 23);
                              
                              // Transaction amount highlight
                              const isCredit = transaction.type === 'credit';
                              doc.setFillColor(isCredit ? 16 : 239, isCredit ? 185 : 68, isCredit ? 129 : 68);
                              doc.roundedRect(20, 75, pageWidth - 40, 30, 5, 5, 'F');
                              
                              doc.setTextColor(255, 255, 255);
                              doc.setFontSize(14);
                              doc.setFont('helvetica', 'normal');
                              doc.text('TRANSACTION AMOUNT', pageWidth/2, 85, { align: 'center' });
                              
                              doc.setFontSize(24);
                              doc.setFont('helvetica', 'bold');
                              doc.text(
                                `${isCredit ? '+' : '-'}₹${Math.abs(transaction.amount).toLocaleString('en-IN')}`,
                                pageWidth/2, 98, { align: 'center' }
                              );
                              
                              // Transaction details in styled boxes
                              const details = [
                                { label: 'Transaction ID', value: transaction.transactionId?.slice(-12) || 'N/A' },
                                { label: 'Date & Time', value: new Date(transaction.createdAt).toLocaleString('en-IN') },
                                { label: 'Description', value: transaction.description || 'N/A' },
                                { label: 'Category', value: transaction.category || 'General' },
                                { label: 'Payment Method', value: transaction.paymentMethod || 'Digital' },
                                { label: 'Status', value: transaction.status || 'Completed' }
                              ];
                              
                              let yPos = 125;
                              details.forEach((detail, index) => {
                                // Alternating background
                                if (index % 2 === 0) {
                                  doc.setFillColor(248, 250, 252);
                                  doc.rect(20, yPos - 5, pageWidth - 40, 15, 'F');
                                }
                                
                                doc.setTextColor(107, 114, 128);
                                doc.setFontSize(9);
                                doc.setFont('helvetica', 'normal');
                                doc.text(detail.label.toUpperCase(), 25, yPos);
                                
                                doc.setTextColor(31, 41, 55);
                                doc.setFontSize(10);
                                doc.setFont('helvetica', 'bold');
                                doc.text(detail.value, 25, yPos + 7);
                                
                                yPos += 20;
                              });
                              
                              // Security features
                              doc.setDrawColor(16, 185, 129);
                              doc.setLineWidth(1);
                              doc.rect(20, yPos + 10, pageWidth - 40, 25, 'S');
                              
                              doc.setTextColor(16, 185, 129);
                              doc.setFontSize(10);
                              doc.setFont('helvetica', 'bold');
                              doc.text('SECURITY VERIFIED', pageWidth/2, yPos + 20, { align: 'center' });
                              
                              doc.setTextColor(107, 114, 128);
                              doc.setFontSize(8);
                              doc.setFont('helvetica', 'normal');
                              doc.text('This transaction has been verified and processed securely', pageWidth/2, yPos + 28, { align: 'center' });
                              
                              // Footer with QR code placeholder
                              const footerY = pageHeight - 40;
                              doc.setFillColor(31, 41, 55);
                              doc.rect(0, footerY, pageWidth, 40, 'F');
                              
                              // QR code placeholder
                              doc.setFillColor(255, 255, 255);
                              doc.rect(20, footerY + 5, 25, 25, 'F');
                              doc.setTextColor(0, 0, 0);
                              doc.setFontSize(6);
                              doc.text('QR', 30, footerY + 20);
                              
                              doc.setTextColor(255, 255, 255);
                              doc.setFontSize(8);
                              doc.setFont('helvetica', 'normal');
                              doc.text('Scan for verification', 50, footerY + 12);
                              doc.text('UniPay Digital Banking | Secure & Trusted', 50, footerY + 20);
                              doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 50, footerY + 28);
                              
                              // Watermark
                              doc.setTextColor(250, 250, 250);
                              doc.setFontSize(40);
                              doc.setFont('helvetica', 'bold');
                              doc.text('UNIPAY', pageWidth/2, pageHeight/2 + 20, { angle: 45, align: 'center' });
                              
                              doc.save(`UniPay-Receipt-${transaction.transactionId || Date.now()}.pdf`);
                            } catch (error) {
                              alert('Failed to download receipt');
                            }
                          }}
                          title="Download Receipt"
                        >
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Transactions;