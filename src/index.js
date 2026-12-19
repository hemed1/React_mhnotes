/* eslint-disable no-unused-vars */
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import * as FirebaseHandle from './components/firebase.js';
import {setSubTasksToParent} from './globals.js';



async function initApp() 
{

  
  try 
  {
    const root = ReactDOM.createRoot(document.getElementById('root'));
    
    // מעבירים את הנתונים כ-Props לקומפוננטה הראשית
    root.render(
      <React.StrictMode>
        <App />     {/* initialData={dbData} */}
      </React.StrictMode>
    );
  } 
  catch (error) 
  {
    console.error("נכשלה טעינת האפליקציה: ", error);
    // כאן אפשר לרנדר מסך שגיאה ייעודי במקום שהאפליקציה תקרוס
  }
}

initApp();

