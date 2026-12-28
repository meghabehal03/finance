import React from 'react';
import { createRoot } from 'react-dom/client';
import FinanceApp from './FinanceApp';

const root = document.getElementById('app');
if (root) {
    createRoot(root).render(<FinanceApp />);
}
