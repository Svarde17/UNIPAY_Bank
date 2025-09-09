
import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ShoppingBag } from 'lucide-react';
import { db, auth } from '../../../firebase/firebaseConfig';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

interface ECommerceModalProps {
  open: boolean;
  onClose: () => void;
}

const ECommerceModal: React.FC<ECommerceModalProps> = ({ open, onClose }) => {
  const [amount, setAmount] = useState('');
  
  const ecommercePlatforms = [
    { 
      name: 'Amazon', 
      url: 'https://www.amazon.in',
      logo: '📦',
      color: 'bg-orange-50 hover:bg-orange-100'
    },
    { 
      name: 'Flipkart', 
      url: 'https://www.flipkart.com',
      logo: '🛒',
      color: 'bg-blue-50 hover:bg-blue-100'
    },
    { 
      name: 'Myntra', 
      url: 'https://www.myntra.com',
      logo: '👗',
      color: 'bg-pink-50 hover:bg-pink-100'
    },
    { 
      name: 'Nykaa', 
      url: 'https://www.nykaa.com',
      logo: '💄',
      color: 'bg-purple-50 hover:bg-purple-100'
    }
  ];

  const handlePlatformClick = async (platform: { name: string; url: string }) => {
    if (!amount || parseFloat(amount) <= 0) {
      alert('Please enter a valid amount first.');
      return;
    }

    if (!auth.currentUser) {
      alert('Please login to make a purchase.');
      return;
    }

    try {
      // Save transaction to Firestore
      await addDoc(collection(db, 'payments'), {
        userId: auth.currentUser.uid,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString(),
        description: `Shopping on ${platform.name}`,
        merchantName: platform.name,
        amount: -Math.abs(parseFloat(amount)),
        category: 'Shopping',
        status: 'Completed',
        type: 'Purchase',
        reference: `EC${Math.random().toString(36).substring(2, 15).toUpperCase()}`,
        location: 'Online',
        timestamp: serverTimestamp(),
      });

      alert(`Purchase of $${amount} on ${platform.name} recorded successfully!`);
      window.open(platform.url, '_blank');
      onClose();
    } catch (error) {
      console.error('Error saving transaction:', error);
      alert('Failed to record transaction. Please try again.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingBag size={20} />
            Select an E-Commerce Platform
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Shopping Amount ($)</label>
            <Input
              placeholder="Enter amount to spend"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              type="number"
              min="0"
              step="0.01"
            />
          </div>
          <p className="text-sm text-gray-600">Choose your preferred platform to start shopping</p>
          
          <div className="grid grid-cols-2 gap-3">
            {ecommercePlatforms.map((platform) => (
              <Button
                key={platform.name}
                variant="outline"
                className={`h-auto p-4 flex flex-col items-center gap-2 ${platform.color} transition-all duration-200`}
                onClick={() => handlePlatformClick(platform)}
              >
                <span className="text-3xl">{platform.logo}</span>
                <span className="font-semibold text-sm">{platform.name}</span>
              </Button>
            ))}
          </div>
          
          <div className="text-xs text-gray-500 text-center mt-4">
            Clicking on a platform will open it in a new tab
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ECommerceModal;