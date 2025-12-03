import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Transaction } from '@/types/transaction';

export function generateTransactionHistoryPDF(transactions: Transaction[], title = 'Transaction History') {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  
  // Header with logo and branding
  doc.setFillColor(59, 130, 246); // Blue background
  doc.rect(0, 0, pageWidth, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('🏦 UniPay', 14, 20);
  
  doc.setFontSize(12);
  doc.setFont('helvetica', 'normal');
  doc.text('Next Generation Digital Banking', 14, 28);
  
  // Report title and date
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 50);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN', { 
    year: 'numeric', month: 'long', day: 'numeric', 
    hour: '2-digit', minute: '2-digit' 
  })}`, 14, 58);
  
  // Summary statistics
  const totalAmount = transactions.reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  const creditAmount = transactions.filter(tx => tx.amount > 0).reduce((sum, tx) => sum + tx.amount, 0);
  const debitAmount = transactions.filter(tx => tx.amount < 0).reduce((sum, tx) => sum + Math.abs(tx.amount), 0);
  
  doc.setFillColor(248, 250, 252);
  doc.rect(14, 65, pageWidth - 28, 25, 'F');
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary:', 18, 75);
  doc.text(`Total Transactions: ${transactions.length}`, 18, 82);
  doc.text(`Total Credits: ₹${creditAmount.toLocaleString('en-IN')}`, 80, 82);
  doc.text(`Total Debits: ₹${debitAmount.toLocaleString('en-IN')}`, 140, 82);
  
  // Transaction table
  const tableColumn = ['Date', 'Description', 'Amount', 'Type', 'Status'];
  const tableRows: any[] = [];

  transactions.forEach(tx => {
    const formattedDate = tx.date
      ? new Date(tx.date).toLocaleDateString('en-IN')
      : '';

    const amountNumber = Number(tx.amount);
    const amountStr = `₹${Math.abs(amountNumber).toLocaleString('en-IN')}`;
    const type = amountNumber >= 0 ? 'Credit' : 'Debit';

    const txData = [
      formattedDate,
      tx.description || tx.merchant || 'N/A',
      amountStr,
      type,
      tx.status || 'Completed'
    ];

    tableRows.push(txData);
  });

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 95,
    styles: { 
      fontSize: 9,
      cellPadding: 3,
      lineColor: [200, 200, 200],
      lineWidth: 0.1
    },
    headStyles: { 
      fillColor: [59, 130, 246],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 60 },
      2: { cellWidth: 30, halign: 'right' },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 25, halign: 'center' }
    },
    margin: { left: 14, right: 14 },
    didDrawPage: (data) => {
      // Footer
      const pageCount = doc.getNumberOfPages();
      const currentPage = doc.getCurrentPageInfo().pageNumber;
      
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      doc.text(
        `Page ${currentPage} of ${pageCount} | UniPay Digital Banking | Confidential`,
        pageWidth / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    }
  });

  const filename = title.toLowerCase().replace(/\s+/g, '-') + '.pdf';
  doc.save(filename);
}

export function generateMonthlyTransactionPDF(transactions: Transaction[], month: string, year: number) {
  const monthlyTransactions = transactions.filter(tx => {
    const txDate = new Date(tx.date);
    return txDate.getMonth() === new Date(month + ' 1, ' + year).getMonth() && 
           txDate.getFullYear() === year;
  });
  
  const title = `Monthly Statement - ${month} ${year}`;
  generateTransactionHistoryPDF(monthlyTransactions, title);
}

export function generateSingleTransactionPDF(transaction: Transaction) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;
  
  // Header
  doc.setFillColor(59, 130, 246);
  doc.rect(0, 0, pageWidth, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('🏦 UniPay', 14, 20);
  
  doc.setFontSize(12);
  doc.text('Transaction Receipt', 14, 28);
  
  // Transaction details
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Transaction Receipt', 14, 50);
  
  const details = [
    ['Transaction ID:', transaction.id || 'N/A'],
    ['Date & Time:', new Date(transaction.date).toLocaleString('en-IN')],
    ['Description:', transaction.description || transaction.merchant || 'N/A'],
    ['Amount:', `₹${Math.abs(transaction.amount).toLocaleString('en-IN')}`],
    ['Type:', transaction.amount >= 0 ? 'Credit' : 'Debit'],
    ['Status:', transaction.status || 'Completed'],
    ['Category:', transaction.category || 'General']
  ];
  
  let yPos = 65;
  doc.setFontSize(11);
  
  details.forEach(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.text(label, 14, yPos);
    doc.setFont('helvetica', 'normal');
    doc.text(value, 70, yPos);
    yPos += 10;
  });
  
  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text(
    'This is a computer generated receipt | UniPay Digital Banking',
    pageWidth / 2,
    doc.internal.pageSize.height - 10,
    { align: 'center' }
  );
  
  doc.save(`transaction-${transaction.id || 'receipt'}.pdf`);
}
