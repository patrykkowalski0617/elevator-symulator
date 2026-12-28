import './emoji';
import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import App from './App';
import * as serviceWorker from './serviceWorker';
import { IS_DEV } from './components/game/shared';

// only the development build may select and copy (see index.css); the real game has no context menu either
if (IS_DEV) {
  document.documentElement.classList.add('dev');
} else {
  document.addEventListener('contextmenu', e => e.preventDefault());
}

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);

// If you want your app to work offline and load faster, you can change
// unregister() to register() below. Note this comes with some pitfalls.
// Learn more about service workers: https://bit.ly/CRA-PWA
serviceWorker.unregister();
