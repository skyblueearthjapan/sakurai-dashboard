import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.jsx';
import { AccessGate } from './AccessGate.jsx';

// AccessGate はここ 1 箇所だけでよい。MobileApp は App の中から描かれるため、
// PC 版・モバイル版のどちらもこのゲートの内側に入る。
ReactDOM.createRoot(document.getElementById('root')).render(
  <AccessGate>
    <App />
  </AccessGate>
);
