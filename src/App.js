

import './App.css';
import './styles.css';
import { useState, useMemo, useRef, useEffect} from 'react';
import * as FirebaseHandle  from './components/firebase.js';
import * as GridHandle      from './components/GridWidget.js';
import AWN from 'awesome-notifications';
import 'awesome-notifications/dist/style.css'; 
import * as Globals from './globals.js';
import Select/* , { StylesConfig }  */from 'react-select';
import './components/menusComponent.css';
import { Plus, Trash2/* , X, ChevronRight, Users, Subtitles, CheckLine, Check, CheckIcon, CheckLineIcon, EllipsisVertical */ } from "lucide-react";
//import { onMessage } from "firebase/messaging";
import { ref /* , push, update */, onValue} from "firebase/database";
import * as DatabaseMng     from './components/DatabaseManagment.js';


// import * as FirebaseHandle from '@common/firebase.js';
// import { UseListenToDatabase } from './components/firebase.js'; 
// import FloatingWindow from './components/FloatingWindow.js';
// import MenusComponent from './components/MenusComponent.js';?
//import { FunctionExpression } from 'firebase/firestore/pipelines';
//import { GetTableData, UpdateField, InsertRecord, UpdateRecord, DeleteRecord, changeDatabase, DataBasesConfigList } from './components/firebase.js';
// import { ifNull } from 'firebase/firestore/pipelines';
//import { floor } from 'firebase/firestore/pipelines';
// import { onMessage } from 'firebase/messaging';
// import { requestForToken, onMessageListener, messaging } from './firebaseConfig';   //Your initialized Firebase SDK





const saveModeEn = { INSERT: 1, UPDATE: 2, DELETE: 3 };
const statusesEn = { Not_done: 1, Done_partially: 2, Done: 3, Archived: 4 };
const listTypesEn = { Reminder: 1, Note: 2, Task: 3, Work: 4, Event: 5, Recipe: 6, ShopList: 7 };

var dataNotes = [];
var dataBaseTable = [];
var dataChilds = [];
var dataListTypes = [];
var dataStatuses = [];
var dataSubject = [];

/// Fields controller vars
var f_update_mode = 0;
var f_dataBaseIndex = 0;
let rowCounter = 0;
const newRowId = () => `row-${Date.now()}-${rowCounter++}`;
//var isShowMessageDatabaseUpdate = false;

// const firebaseConfig = FirebaseHandle.DataBasesConfigList[0];
// let app ;  //= initializeApp(firebaseConfig);
// let database; // = getDatabase(app);
var appVersion = "";
var isAddFromThisDevice = true;
var notifierRef;



export default function App(/*  {dbData} */ )
{
  const dbData = {'dataNotes': dataNotes, 'dataBaseTable': dataBaseTable, 'dataChilds': dataChilds, 'dataListTypes': dataListTypes, 'dataStatuses': dataStatuses, 'dataSubject': dataSubject};
  const [selectedItem, setSelectedItem] = useState(null);
  const [data, setData] = useState(dbData);   //initDB());
  const [isShowGrid, setIsShowGrid] = useState(false);
  const [gridData, setGridData] = useState(null);
  const [selectedCode, setSelectedCode] = useState(2);
  const [isMenuOpen1, setIsMenuOpen1] = useState(false);
  const [selectedDatabaseIndex, setSelectedDatabaseIndex] = useState(null);
  const [isListenDatabase, setIsListenDatabase] = useState(true);
  const [isShowPasswordScreen, setIsShowPasswordScreen] = useState(true);
  const [isShowDatabasesManage, setIsShowDatabasesManage] = useState(false);
  //const [isAddFromThisDevice, setIsAddFromThisDevice] = useState(false);
  const [token, setToken] = useState("");


  // Get URL parameters like ?=dbIndex = 1
  //checkUrlComeWithObjectID();
  
  
  if (data !== null)
  {
    dataNotes = data['dataNotes'];
    dataChilds = data['dataChilds'];
    dataListTypes = data['dataListTypes'];
    dataStatuses = data['dataStatuses'];
    dataSubject = data['dataSubject'];
    dataBaseTable = data['dataBaseTable'];
  }


  f_dataBaseIndex = FirebaseHandle.dataBaseIndex;

  

  //** Container of Notication Messages */
  notifierRef = 
        useRef(new AWN({
                  position: 'top-left',
                  durations: { global: 4000 }, // How long the notification stays visible
                  labels: {
                    async: 'טוען את המידע...', // Custom message during the spinner
                    success: 'הפעולה הצליחה' // Replace 'Succ' with whatever you want
                  },
                  // 1. You MUST define async success behavior in the global configuration options
                  async: {
                    success: 'הפעולה הסתיימה!' // This serves as the fallback title/toast flag
                  }
                }));


  //** Fetch Reminder Notification token on mount */
  useEffect(() => 
  {
    if (isShowPasswordScreen) return;

    // ** Fetch token on mount */
    FirebaseHandle.requestForToken().then((token) => setToken(token));
    
    // 2. Listen for foreground messages forwarded by firebase-messaging-sw.js
    const handleSwMessage = (event) => 
    {
      if (event.data?.type === "FOREGROUND_PUSH") 
      {
        const payload = event.data.payload;
        console.log("Foreground reminder received:", payload.data, "objectID: " + String(payload.data?.objectID ?? "0") + "  firebaseID: " + String(payload.data?.firebaseID ?? ""));
        // Play your alert sound
        Globals.PlaySound("drama_notification.mp3");
      }
    };

    if ("serviceWorker" in navigator) 
    {
      navigator.serviceWorker.addEventListener("message", handleSwMessage);
    }

    return () => 
    {
      if ("serviceWorker" in navigator) 
      {
        navigator.serviceWorker.removeEventListener("message", handleSwMessage);
      }
    };

    // Listen for foreground messages (when the tab is open on screen)
    // const unsubscribe = onMessage(FirebaseHandle.messaging, (payload) => 
    // {
    //   console.log("Foreground message received:", payload);

    //   // 1. Play your custom notification sound
    //   const audio = new Audio("./assets/audio/whatsapp_new_notification.mp3"); // Place alert.mp3 inside your public/ folder
    //   audio.play().catch((err) => 
    //   {
    //     console.log("Browser blocked autoplay until user clicks on the page:", err);
    //   });
    // });
    //return () => unsubscribe();

    // Listen for foreground push events
    //onMessage(FirebaseHandle.messaging)
    //FirebaseHandle.onMessageListener()     // onMessage()
      // .then((payload) => 
      // {
      //   alert(`Foreground Notification: ${payload.notification.title} - ${payload.notification.body}`);
      // })
      // .catch((err) => console.log("failed: ", err));
       // Clean up listener when component unmounts
  }, [isShowPasswordScreen]);


  //** Listen to new records aarrived from Other users*/
  useEffect(() => 
  {
    if (isShowPasswordScreen) return;

    // 1. Create a reference to the specific 'table' (node) in your database
    const dataRef = ref(FirebaseHandle.database, "TBL_Notes");

    // Set up the Function var for real-time listener
    const firebaseData = onValue(dataRef, (snapshot) => 
                                          {
                                            if (snapshot.exists()) 
                                            {
                                              // if (snapshot.val()) 
                                              // {
                                              //   console.debug("🟢 Get data live from Firebase server!");
                                              // } 
                                              // else 
                                              // {
                                              //   console.debug("🔴 Error when get data! Listening only to local cache.");
                                              // }
                                              const dataItems = [];
                                              let formattedData;
                                              const isFromThisDevice = FirebaseHandle.getIsUpdatingInInsertMode();
                                              if (!isFromThisDevice)
                                              {
                                                snapshot.forEach( (childSnapshot) => 
                                                                  {
                                                                    const record = childSnapshot.val();
                                                                    formattedData = {...record, FirebaseID: childSnapshot.key};      //Object.keys(record).map(key => ({...record, id: key }));
                                                                    if (record['id']!==undefined)
                                                                    {
                                                                      formattedData = {...record, id: childSnapshot.key} 
                                                                    }
                                                                    dataItems.push( formattedData )});
                                              }
                                              /// Function to execute - will Fired when other device add/update records
                                              const func = FirebaseHandle.getFuncWhenUpdate();
                                              if (func !== null && !isFromThisDevice) 
                                              {
                                                func();
                                              }
                                              if (!isFromThisDevice)
                                              {
                                                //** Load fresh data feom DB */
                                                ListenToDB(dataItems);
                                              }

                                              return (dataItems)
                                            }
                                            return ([]);
                                          },
                                          (err) => 
                                          {
                                            console.error("Firebase read error: ", err);
                                            //dataDB = [];
                                            //setData([]);
                                            //setError(err);
                                            //setLoading(false);
                                            return ([]);
                                          }); 


    // Execute the Function var
    return () => firebaseData();

   

  }, [isShowPasswordScreen]);

  
  // async function initDB()
  // {
  //     await checkUrlComeWithObjectID();
  //     return dbData;
  // }

  //** Get URL parameters like ?=dbIndex = 1 */
  // async function checkUrlComeWithObjectID()
  // {
  //   // Get URL parameters like ?=dbIndex = 1
  //   const queryParameters = new URLSearchParams(window.location.search)
  //   const noteID = queryParameters.get("NoteID")
  //   if (noteID && noteID!=="")
  //   {
  //       alert(noteID);
  //       const record = await FirebaseHandle.GetQuerySync("TBL_Notes", "NoteID", "=", noteID);
  //       setSelectedItem(record[0]);
  //   }
  // }

  //** Save/Send scheduled Reminder notification*/
  const saveScheduleReminder = async (recordObject, saveMode) => 
  {
      var result = true;

      if (!token /* || !reminderText || !scheduleDateTime */) 
      {
        alert("Please grant notification permission and fill in all fields.");
        return;
      }

      if (new Date(recordObject.DateDue).getTime() < new Date().getTime())
      {
        return;
      }

      try 
      {
        // Convert selected date/time to a UNIX timestamp (milliseconds)
        var tableName = "TBL_Reminders";
        //** When update scheduledTime, Delete All the old records for objectID */
        if (saveMode===2)
        {
          const data = await FirebaseHandle.GetQuerySync(tableName, "objectID", "=", recordObject.NoteID);
          for (const record of data) 
          {
            if (record["FirebaseID"] !== undefined)
            {
              await FirebaseHandle.DeleteRecord(tableName, record["FirebaseID"]);  
            }
            // else
            // {
            //   await FirebaseHandle.DeleteRecord(tableName, record.name);
            // }
          }
        }
        
        //** Add Record to Reminder table */
        const now = new Date();
        var date = new Date(recordObject.DateDue);
        var textReminder = recordObject.DateDue + " - " + recordObject.Title;
        var targetTimestamp = Globals.dateSetFormatLatin(date);
        var json =  {
                      token: token, 
                      text: textReminder, 
                      scheduledTime: targetTimestamp,
                      objectID: recordObject.NoteID,
                      firebaseID: recordObject.FirebaseID,
                      url: "?NoteID=" + String(recordObject.NoteID)
                    };
        
        //** Add Record to Reminder table - 1 hour before */
        var newRecoredID = await FirebaseHandle.InsertRecord(tableName, json);
        
        // Less 1 hour before anothder reminder
        date.setHours(date.getHours() - 1);
        if (date > now)
        {
          targetTimestamp = Globals.dateSetFormatLatin(date);
          textReminder = "תזכורת בעוד שעה - " + recordObject.DateDue + " - " + recordObject.Title;
          json = {
                  token: token, 
                  text: textReminder, 
                  scheduledTime: targetTimestamp,
                  objectID: recordObject.NoteID,
                  firebaseID: recordObject.FirebaseID,
                  url: "?NoteID=" + String(recordObject.NoteID)
                 };
          newRecoredID = await FirebaseHandle.InsertRecord(tableName, json);
        }

        result = newRecoredID && newRecoredID!=="";
      } 
      catch (error) 
      {
        result = false;
        console.error("Error saving to database:", error);
      }


      return result;
  };
  
  /** Load data from DB when other device add/update records */
  function ListenToDB(newData) 
  {   
    // NOT need - Come from parameter 'newData'
    //var newData = UseListenToDatabase("TBL_Notes");
    
    if (isListenDatabase && newData && newData.length > 0) 
    {
      setIsListenDatabase(false);
      
      /** Set the Sub-Tasks objects to the Parent Task object, based on the NoteID **/
      [newData, dataChilds] = Globals.setSubTasksToParent(newData, dataChilds, "NoteID", "SubTasks");
    
      // const newList = {...data, dataNotes: notesData, dataChilds: dataChilds }
      // setData(newList);
      handleSaveData([newData, dataChilds], null, false); 

      FirebaseHandle.setFuncWhenUpdate(eventWhenUpdated);

      if (!isAddFromThisDevice)
      {
        Globals.PlaySound("dream_bonus_notification.mp3");
      }
    }

    /* if (FirebaseHandle.getFuncWhenUpdate() === null)
    {
      FirebaseHandle.setFuncWhenUpdate(eventWhenUpdated);
    } */
  }

  /** Fired when other device add/update records */
  function eventWhenUpdated()
  {
      FirebaseHandle.setFuncWhenUpdate(null);
      setIsListenDatabase(true);

      isAddFromThisDevice = false;
      //Globals.PlaySound("dream_bonus_notification.mp3");
  }

  async function getData() 
  {
    //await FirebaseHandle.changeDatabase(FirebaseHandle.dataBaseIndex);

    dataBaseTable = await FirebaseHandle.GetTableDataSync("TBL_Databases");
  
    dataNotes = await FirebaseHandle.GetTableDataSync("TBL_Notes");
    dataNotes = [...dataNotes].sort((a, b) => a.ID - b.ID);
    
    dataChilds = await FirebaseHandle.GetTableDataSync("TBL_NotesChilds");
  
    /// Set the Sub-Tasks objects to the Parent Task object, based on the NoteID
    [dataNotes, dataChilds] = Globals.setSubTasksToParent(dataNotes, dataChilds, "NoteID", "SubTasks");
  
    dataListTypes = await  Globals.mapToLookupObject('TBL_ListTypes');
    dataStatuses = await  Globals.mapToLookupObject('TBL_Statuses');
    dataSubject = await  Globals.mapToLookupObject('TBL_Subjects');
    
    //FirebaseHandle.setFuncWhenUpdate(eventWhenUpdated);
    
    //await FirebaseHandle.getDatabaseIndexFromFile("launch.json");
    // await FirebaseHandle.dispose();
    // app = initializeApp(firebaseConfig);
    // database = getDatabase(app);

    appVersion = Globals.getVersionNumber();

    return dataNotes;
  }

  function handleSelectItem(selectedObject)
  { 
    f_update_mode = 0;
    isAddFromThisDevice = true;
    if (selectedObject !== null)
    {
      setSelectedItem((prev) => prev?.NoteID === selectedObject.NoteID ? null : selectedObject);
    }
    else
    {
      setSelectedItem(null);
    }
  }

  /** When save SubTasks **/
  async function handleSaveData( tablesData, recordObject, isHandleScheduleReminder, saveMode )
  {
      [dataNotes, dataChilds] = tablesData;
      
      dataNotes = [...dataNotes].sort((a, b) =>   (
                                                    ((b.LastUpdateDate && b.LastUpdateDate !== "") && (a.LastUpdateDate && a.LastUpdateDate !== "")
                                                    ? String(b.LastUpdateDate).localeCompare(String(a.LastUpdateDate))
                                                    : ""
                                                    )
                                                  ));
      const newList = {...data, dataNotes: dataNotes, dataChilds: dataChilds }
      setData(newList);

      if (recordObject && isHandleScheduleReminder)
      {
        await saveScheduleReminder(recordObject, saveMode);
      }
  }

  function handleSaveLookup(tableName, newData)
  {
    if (tableName==="TBL_Subjects")
    {
      dataSubject = newData;
      const newList = {...data, dataSubject: dataSubject }
      setData(newList);
    }

    //setSelectedItem(null);
    handleSelectItem(selectedItem);
  }

  async function onGridSaveFuncName( tableName, records)
  {
    var result = false;


    for (var i=0; i<records.length; i++)
    {
      const record = records[i];
      const values = {}; 
      values[record.fieldName] = record.value;

      if (record.value === 'deleted')
      {
        result = await FirebaseHandle.DeleteRecord(tableName, record.id);
        dataNotes = [...dataNotes].filter((item) => item.id !== record.id);
      }
      else
      {
        /// Check if record haz field 'FierebaseID' to find the record in Firebase
        if (record.itemObject && record.itemObject['FirebaseID'] === undefined)
        {
          const dataFound = await FirebaseHandle.GetQuerySync(tableName, "ID", "=", record.id)
                        .then((data) => 
                              {
                                return data;
                              })
                        .catch((error) => function() 
                              { 
                                console.error("Error updating record:", error);
                              });
          if (dataFound && dataFound.length > 0 && dataFound[0]['FirebaseID'] !== undefined)
          {
            record.id = dataFound[0]['FirebaseID'];
          }
        }
        
        result = await FirebaseHandle.UpdateField(tableName, record.id, values);
        
        if (tableName === 'TBL_Notes')
        {
          dataNotes = [...dataNotes].map((item) => (item.id === record.id) ? {...record.itemObject, [record.fieldName]: record.value} : item);
        }
      }
    
    }

  
    if (records.length>0)
    {
      if (result)
      {
          notifierRef.current.success("השמירה הצליחה");
      }
      else
      {
          notifierRef.current.alert("השמירה נכשלה");
      }
    }


    let newList;
    let newData;

    switch (tableName)
    {
      case 'TBL_Databases':
        newData = await FirebaseHandle.GetTableDataSync("TBL_Databases");
        newList = {...data, dataBaseTable: newData };
        break;

      case 'TBL_NotesChilds':
        newData = await FirebaseHandle.GetTableDataSync("TBL_NotesChilds");
        newList = {...data, dataChilds: newData };
        break;

      case 'TBL_ListTypes':
        newData = await FirebaseHandle.GetTableDataSync("TBL_ListTypes");
        newList = {...data, dataListTypes: newData }
        break;

      case 'TBL_Statuses':
        newData = await FirebaseHandle.GetTableDataSync("TBL_Statuses");
        newList = {...data, dataStatuses: newData }
        break;
      case 'TBL_Subjects':
        newData = await FirebaseHandle.GetTableDataSync("TBL_Subjects");
        newList = {...data, dataSubject: newData }
        break;

      case 'TBL_Notes':
      default:
        newData = await FirebaseHandle.GetTableDataSync("TBL_Notes");
        newList = {...data, dataNotes: newData }
    }
    
    setData(newList);

    return newData;
  }

  function handleGoHome()
  {
    setIsShowGrid(false);
    setIsShowDatabasesManage(false);
  }

  function showDataGridNotes()
  {
  
    setIsShowGrid(!isShowGrid);
    setSelectedCode(21)

    const arrayColumns = [
                          {caption: 'מזהה', fieldName: 'NoteID', type: 'number', width: '100px', color: '#303033'}, 
                          {caption: 'כותרת', fieldName: 'Title', type: 'string', width: '320px', color: '#c73c20'},
                          {caption: 'תיאור', fieldName: 'Description', type: 'string', width: '400px', color: '#303033'},
                          {caption: 'סוג פריט', fieldName: 'ListTypeID', type: 'number', width: '160px', color: '#303033', lookupTable: dataListTypes},
                          {caption: 'סטטוס', fieldName: 'StatusID', type: 'number', width: '160px', color: '#303033', lookupTable: dataStatuses},
                          {caption: 'תגיות', fieldName: 'SubjectLabels', type: 'string', width: '230px', color: '#303033'},
                          {caption: 'ת. ביצוע', fieldName: 'DateDue', type: 'date', width: '200px', color: '#303033'},
                          {caption: 'מועדפים', fieldName: 'IsFavorite', type: 'number', width: '110px', color: '#303033'},
                          {caption: 'ת. עדכון אחרון', fieldName: 'LastUpdateDate', type: 'date', width: '240px', color: '#303033'},
                          {caption: 'מזהה רשומה', fieldName: 'FirebaseID', type: 'string', width: '280px', color: '#303033'},
                        ]

    GridHandle.GridReset();

    
    setGridData(
      <GridHandle.GridWidget  data={dataNotes} title='ניהול פתקים' tableName='TBL_Notes' arrayColumns={arrayColumns} 
                              top='190px' left='150px' width='2080px' height='900px' onSaveFuncName={onGridSaveFuncName} />
    );
  }

  async function showDataGridChilds()
  {
    dataChilds = await FirebaseHandle.GetTableDataSync("TBL_NotesChilds");
    
    const newList = {...data, dataChilds: dataChilds }
    setData(newList);
    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)

    const arrayColumns = [
       {caption: 'מזהה פתק', fieldName: 'NoteID', type: 'number', width: '130px', color: '#303033'}, 
       {caption: 'תוכן', fieldName: 'Title', type: 'string', width: '350px', color: '#303033'},
       {caption: 'בוצע', fieldName: 'IsDone', type: 'bool', width: '70px', color: '#303033'},
       {caption: 'מזהה רשומה', fieldName: 'FirebaseID', type: 'string', width: '280px', color: '#303033'},
                          ]
    GridHandle.GridReset();

    setGridData(
      <GridHandle.GridWidget data={dataChilds} title='ניהול נתונים' tableName='TBL_NotesChilds' arrayColumns={arrayColumns} 
                                        top='190px' left='150px' width='950px' height='900px' onSaveFuncName={onGridSaveFuncName} />
    );
  }

  function showDataGridDatabase()
  {
    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)

     const arrayColumns = [
                            {caption: 'מזהה', fieldName: 'ID', type: 'number', width: '130px', color: '#303033'}, 
                            {caption: 'מזהה רשומה', fieldName: 'FirebaseID', type: 'string', width: '270px', color: '#303033'}, 
                            {caption: 'כותרת', fieldName: 'Title', type: 'string', width: '280px', color: '#303033'},
                            {caption: 'שם', fieldName: 'DBName', type: 'string', width: '200px', color: '#303033'},
                            {caption: 'לינק ראשי', fieldName: 'BaseUrl', type: 'string', width: '280px', color: '#303033'}, 
                            {caption: 'לינק לאחסון', fieldName: 'BaseUrlForStorage', type: 'string', width: '280px', color: '#303033'},
                            {caption: 'נומרטור', fieldName: 'NumeratorNotesID', type: 'number', width: '130px', color: '#303033'},
                            {caption: 'סוג', fieldName: 'TypeID', type: 'number', width: '100px', color: '#303033'},
                          ]

    GridHandle.GridReset();
    //GridHandle.f_grid_mode = 0

    setGridData(
      <GridHandle.GridWidget  data={dataBaseTable} title='ניהול נתונים' tableName='TBL_Databases' arrayColumns={arrayColumns} 
                              top='210px' left='150px' width='1730px' height='870px' onSaveFuncName={onGridSaveFuncName} />
    );

  }

  async function showDataGridMainDatabase()
  {
    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)


    //await FirebaseHandle.changeDatabase(3);

    const dataBaseTable = await FirebaseHandle.GetTableDataSync('TBL_Databases');

    const arrayColumns = [
                            {caption: 'מזהה', fieldName: 'ID', type: 'number', width: '130px', color: '#303033'},
                            {caption: 'מזהה רשומה', fieldName: 'FirebaseID', type: 'string', width: '270px', color: '#303033'},  
                            {caption: 'כותרת', fieldName: 'Title', type: 'string', width: '280px', color: '#303033'},
                            {caption: 'שם', fieldName: 'DBName', type: 'string', width: '200px', color: '#303033'},
                            {caption: 'לינק ראשי', fieldName: 'BaseUrl', type: 'string', width: '280px', color: '#303033'}, 
                            {caption: 'לינק לאחסון', fieldName: 'BaseUrlForStorage', type: 'string', width: '280px', color: '#303033'},
                            {caption: 'נומרטור', fieldName: 'NumeratorNotesID', type: 'number', width: '130px', color: '#303033'},
                            {caption: 'סוג', fieldName: 'TypeID', type: 'number', width: '100px', color: '#303033'},
                          ]

    GridHandle.GridReset();
    //GridHandle.f_grid_mode = 0

    setGridData(
      <GridHandle.GridWidget  data={dataBaseTable} title='ניהול מסד-נתונים ראשי' tableName='TBL_Databases' arrayColumns={arrayColumns} 
                              top='210px' left='150px' width='1730px' height='870px' onSaveFuncName={onGridSaveFuncName} />
    );

    //await FirebaseHandle.changeDatabase(0);
  }

  async function showDataGridStatuses()
  {
    if (!isShowGrid)
    {
      const data = await  FirebaseHandle.GetTableDataSync('TBL_Statuses');

      const arrayColumns = [
                            {caption: 'מזהה', fieldName: 'ID', type: 'number', width: '100px', color: '#303033'},
                            {caption: 'תוכן', fieldName: 'Description', type: 'string', width: '400px', color: '#303033'},
                           ];

      GridHandle.GridReset();

      setGridData(
          <GridHandle.GridWidget 
                        data={data} 
                        title='ניהול סטטוסים' 
                        tableName='TBL_Statuses' 
                        arrayColumns={arrayColumns} 
                        top='120px' 
                        left='150px' 
                        width='560px' 
                        height='900px' 
                        onSaveFuncName={onGridSaveFuncName} />);
    }
     
    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)


  }

  async function showDataGridListTypes()
  {
    if (!isShowGrid)
    {
      const data = await  FirebaseHandle.GetTableDataSync('TBL_ListTypes');

      const arrayColumns = [
                            {caption: 'מזהה', fieldName: 'ID', type: 'number', width: '100px', color: '#303033'},
                            {caption: 'תוכן', fieldName: 'Description', type: 'string', width: '400px', color: '#303033'},
                          ]
      
      GridHandle.GridReset();

      setGridData(
          <GridHandle.GridWidget 
                          data={data} 
                          title='ניהול סוגי פריטים' 
                          tableName='TBL_ListTypes' 
                          arrayColumns={arrayColumns} 
                          top='120px' 
                          left='150px' 
                          width='560px' 
                          height='900px' 
                          onSaveFuncName={onGridSaveFuncName} />);    
    }

    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)

  }

  async function showDataGridSettings()
  {
    if (!isShowGrid)
    {
      const data = await  FirebaseHandle.GetTableDataSync('TBL_Settings');

      const arrayColumns = [
                            {caption: 'מזהה', fieldName: 'FirebaseID', type: 'number', width: '100px', color: '#303033'},
                            {caption: 'תוכן', fieldName: 'BuzzerMinutes', type: 'number', width: '400px', color: '#303033'},
                            {caption: 'זמן לנודניק', fieldName: 'EarlyAlarmMinutes', type: 'number', width: '400px', color: '#303033'},
                            {caption: 'מסד-נתונים ראשי', fieldName: 'MainDataName', type: 'string', width: '400px', color: '#303033'},
                            {caption: 'כתובת מסד-נתונים ראשי', fieldName: 'MainDatabaseUrl', type: 'string', width: '400px', color: '#303033'},
                            {caption: 'מסד-נתונים כברירת-מחדל', fieldName: 'DefaultDatabaseID', type: 'string', width: '400px', color: '#303033'},
                            {caption: 'כתובת מייל', fieldName: 'UserEmail', type: 'string', width: '400px', color: '#303033'},
                            {caption: 'סיסמה', fieldName: 'UserPassword', type: 'string', width: '400px', color: '#303033'},
                           ];

      GridHandle.GridReset();

      setGridData(
          <GridHandle.GridWidget 
                        data={data} 
                        title='פרמטרים כלליים' 
                        tableName='TBL_Settings' 
                        arrayColumns={arrayColumns} 
                        top='120px' 
                        left='150px' 
                        width='2080px' 
                        height='900px' 
                        onSaveFuncName={onGridSaveFuncName} />);
    }
     
    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)
  }

  async function showDataGridSubjects()
  {
    if (!isShowGrid)
    {
      const data = await  FirebaseHandle.GetTableDataSync('TBL_Subjects');

      const arrayColumns = [
                            {caption: 'מזהה', fieldName: 'ID', type: 'number', width: '100px', color: '#303033'},
                            {caption: 'תוכן', fieldName: 'Description', type: 'string', width: '400px', color: '#303033'},
                           ];

      GridHandle.GridReset();

      setGridData(
          <GridHandle.GridWidget 
                        data={data} 
                        title='ניהול תגיות, מילות-מפתח' 
                        tableName='TBL_Subjects' 
                        arrayColumns={arrayColumns} 
                        top='120px' 
                        left='150px' 
                        width='560px' 
                        height='900px' 
                        onSaveFuncName={onGridSaveFuncName} />);
    }
     
    setIsShowGrid(!isShowGrid);
    setSelectedCode(2)
  }

  function GetMenuComponent()
  {
    //Globals.ControMoveAndResizeInitialize('database-window', controlWindow);

    return (
        <nav className="navbar">
        
            <ul className="nav-menu">
                
                <li key='1' className='nav-item'>
                    <a key='1' className={(selectedCode === 1) ? "active" : ""} href="#home" onClick={(e) => handleGoHome()}>Home</a>
                </li>
                
                
                {/* <!-- First Dropdown Parent --> */}
                <li key='2'className="nav-item">
                    <a key={2} href="#services" className={`has-children ${(selectedCode === 2) ? "active" : ""}`} onClick={(e) => setSelectedCode(2)}>שרותים</a>
                
                    {/* <!-- Level 1 Dropdown --> */}
                    <ul className="submenu">
                      {FirebaseHandle.G_UserID ===1 &&
                            <li>
                                <a href="#web-design" className="has-children" onClick={(e) => toggleMenu1()}>מסד-נתונים</a>
                                {/* //**  Level 2 Dropdown (Submenu) */}
                                <ul className="submenu">
                                    {/*  Change DB */}
                                    <li>
                                      <a key={22} href="#child" onClick={(e) => setIsShowDatabasesManage(!isShowDatabasesManage)}>ניהול מסדי-נתונים</a>
                                    </li>
                                    
                                    <li>
                                      <a key={21} href='#note'  className='has-children'>החלפת מסד</a>
                                        <ul className="submenu" value={selectedDatabaseIndex}  style={{listStyleType: 'none', direction: 'ltr', textAlign: 'left', backgroundColor: '#edcb8b'}}  onChange={(e) => handleSelectDatabase(Number(e.target.value))} >
                                        {
                                            FirebaseHandle.DataBasesConfigList.map((item, index) =>
                                            (
                                                <li key={index} style={{width: '200px'}} onClick={(e) => handleSelectDatabase(index)}>
                                                  <a href={`#${index}`} > {`${index+1} - ${item.projectId}`} </a> 
                                                </li>
                                            ))
                                        }
                                        </ul>
                                    </li>
                                    
                                    <li><a key={22} href="#child" onClick={(e) => FirebaseHandle.changeIDs('TBL_Notes')}>צמצום מזהי פתקים</a></li>
                                    <li><a key={23} href="#database2" /* onClick={(e) => showDataGridDatabase()} */>פנויי</a></li>
                                </ul>
                            </li>
                      }
                                  
                      {/* <!-- Nested Submenu Parent --> */}
                      <li>
                          <a href='#development' className="has-children">ניהול נתונים</a>
                          <ul className="submenu">
                              <li><a key={21} href='#note'          onClick={(e) => showDataGridNotes()} className='has-children'>טבלת פתקים</a></li>
                              <li><a key={22} href="#child"         onClick={(e) => showDataGridChilds()}>טבלת בנים</a></li>
                              <li><a key={23} href="#database"      onClick={(e) => showDataGridDatabase()}>טבלת מסד-נתונים</a></li>
                              <li><a key={23} href="#database-main" onClick={(e) => showDataGridMainDatabase()}>טבלת מסד-נתונים מרכזי</a></li>
                              <li><a key={23} href="#statuses"      onClick={(e) => showDataGridStatuses()}>טבלת סטטוסים</a></li>
                              <li><a key={23} href="#list_types"    onClick={(e) => showDataGridListTypes()}>טבלת סוגי-פריט</a></li>
                              <li><a key={23} href="#subjects"      onClick={(e) => showDataGridSubjects()}>טבלת תגיות, נושאים, מילות-מפתח</a></li>
                              <li><a key={23} href="#setting"       onClick={(e) => showDataGridSettings()}>טבלת פרמטרים כלליים</a></li>
                          </ul>
                      </li>
                      
                      {/* <li><a href="#marketing">שוק</a></li> */}
                    </ul>
                </li>
                
    
              
                <li key='3' className="nav-item">
                    <a key='3' className={(selectedCode === 3) ? "active" : ""} onClick={(e) => setSelectedCode(3)} href="#contact">Contact</a>
                </li>
    
    
                {/* <!-- Second Dropdown Parent --> */}
                <li key='4' className="nav-item">
                    <a key='4' className={"has-children" + (selectedCode === 4 ? " active" : "")} href="#about"  onClick={(e) => setSelectedCode(4)}>About</a>
                    <ul className="submenu">
                        <li><button>Our Team</button></li>
                        <li><button>Company History</button></li>
                    </ul>
                </li>   
    
            </ul>
            
        </nav>
    );
  }

  async function handleSelectDatabase(dbIndex)
  { 
    f_dataBaseIndex = dbIndex;
    setSelectedDatabaseIndex(dbIndex);

    await FirebaseHandle.changeDatabase(dbIndex);

    setIsShowGrid(false);
  }

  async function handleInsert()
  {
      //setIsAddFromThisDevice(true);
      isAddFromThisDevice = true;
      const itemObject = Note();
      handleSelectItem(itemObject);
  }

  function toggleMenu1() 
  {
      setSelectedCode(2);
      setIsMenuOpen1(!isMenuOpen1);
  }   

  async function handleUserAuthenticationConfirm(dbIndex, mainDatabase)
  {
    if (mainDatabase)
    {
      DatabaseMng.setMainSettingDatabase(mainDatabase);
    }

    if (dbIndex > -1)
    {
      await getData();
    
      const dbData = {'dataNotes': dataNotes, 'dataBaseTable': dataBaseTable, 'dataChilds': dataChilds, 'dataListTypes': dataListTypes, 'dataStatuses': dataStatuses, 'dataSubject': dataSubject};
      setData(dbData);
      
      isAddFromThisDevice = true;
      setIsShowPasswordScreen(false);
    }
  }
  
  function handleUserAuthenticationExit()
  {
    //etIsShowPasswordScreen(false);
    
    // Attempt to close the window (only works if opened via JS script)
    //window.close();

    // Recommended alternative: Redirect the user away
    window.location.href = "https://google.com"; 
  }




  return (

    <div className='App'>

        {!isShowPasswordScreen && GetMenuComponent()}


        {isShowPasswordScreen && !isShowDatabasesManage &&
          <FirebaseHandle.AuthenticationScreen onConfirm={handleUserAuthenticationConfirm} onExit={handleUserAuthenticationExit}/>
        }


        {/* List */}
        {!isShowPasswordScreen && !isShowGrid && !isShowDatabasesManage &&
          <div className="app"> 

            <ListData 
                data={dataNotes} 
                selectedItem ={selectedItem} 
                onSelectedItem={handleSelectItem} 
                onSaveData={handleSaveData}/>

            {selectedItem && 
                <NoteScreen 
                    selectedItem={selectedItem} 
                    onSelectedItem={handleSelectItem}
                    onSaveData={handleSaveData}
                    onSaveLookup={handleSaveLookup} />
            }
          </div>
        }


        {isShowDatabasesManage &&
            <DatabaseMng.DatabaseManagement />
        }


        {!isShowPasswordScreen && isShowGrid && !isShowDatabasesManage && gridData }


        {/* Caption of the Application */}
        <div style={{zIndex: '1'}}>
          <p style={{position: 'absolute', display: 'flex', flexDirection: 'row', top: '70px', left: '100px', color: '#e2e4f7', direction: 'rtl',
                                           textShadow: '9px 9px 15px rgba(68, 68, 71, 0.6)', fontFamily: 'Tahoma', fontStyle: 'normal', fontSize: '50px', fontWeight: '500px'}}>משימות ופתקים</p>
            {/* <img 
            src="./note_small.png" 
            alt="Avatar" 
            backgroundColor="transparent"
            style={{/* width: '100%', height: '100%', objectFit: 'fill',  borderRadius: '50%' }} ></img> */}
        </div>
        

        {/* Add button to insert new note */}
        {!isShowPasswordScreen && 
          <buttom type='button' style={{position: 'absolute', display: 'flex', left: '50px', top: '88%', width: '90px', height: '90px', objectFit: 'cover'}} onClick={handleInsert}>
            <img 
              src="/assets/images/plus3.png" 
              alt="Avatar" 
              backgroundColor="transparent"
              style={{objectFit: 'fill'}} 
            >
            </img>
          </buttom>
        }

        {/* Version number */}
        <footer style={{position: 'absolute', display: 'flex', gap: '700px', flexDirection: 'row', justifyContent: 'left', paddingBottom: '10px',
                        bottom: '0', left: '0', width: '100%', height: '26px', backgroundColor: '#c8c8cd', fontSize: '17px', textAlign: 'left', direction: 'ltr', paddingTop: '7px'}}>

          <p style={{margin: '0', paddingLeft: '30px', textAlign: 'left'}}>© 2024 Hemed. All rights reserved.</p>
          
          <p style={{textAlign: 'center'}}>Version: <span style={{color: 'yellow'}}>{appVersion}</span></p>
          {/* <p style={{color: 'white', direction: 'rtl', textAlign: 'right', fontSize: '20px', paddingRight: '30px'}}>
              <span>מס׳ פריטים:</span>  
              &nbsp;
              <span style={{color: 'yellow', fontWeight: '600px'}}>{dataNotes.length}</span>
          </p> */}
        </footer>

    </div>

  );

}


function ListData({data, selectedItem, onSelectedItem, onSaveData}) 
{
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [sortBy, setSortBy] = useState('date_update'); 
  const [sortByDesc, setSortByDesc] = useState('תאריך עדכון אחרון'); 
  const [searchText, setSearchText] = useState('');
  const [isWithArchive, setIsWithArchive] = useState(false);
  const [currentFilterListTypeValue, setCurrentFilterListTypeValue] = useState([]);
  const [currentFilterStatusValue, setCurrentFilterStatusValue] = useState([{label: 'הכל, בלי ארכיון', value: 98}]);
  const [dateDueFrom, setDateDueFrom] = useState(null);
  const [dateDueUntil, setDateDueUntil] = useState(null);
  
  const [isShowGridForRestore, setIsShowGridForRestore] = useState(false);
  const [isShowGrid, setIsShowGrid] = useState(isShowGridForRestore);
  const [gridData, setGridData] = useState(null);
  const filterPanelBackcolor = "var(--color-panel_5)";
  const filterPanelForeColor = "#fefeff";
  const filterButtonBackcolor = "#fefeff";
  const filterListTypeData = 
  [
    // {label: 'בטווח תאריכים', value: 97},
    {label: dataListTypes.find((item) => item.value===listTypesEn.Task).label, value: listTypesEn.Task},
    {label: dataListTypes.find((item) => item.value===listTypesEn.Note).label, value: listTypesEn.Note},
    {label: dataListTypes.find((item) => item.value===listTypesEn.Reminder).label, value: listTypesEn.Reminder},
    {label: dataListTypes.find((item) => item.value===listTypesEn.Work).label, value: listTypesEn.Work},
    {label: dataListTypes.find((item) => item.value===listTypesEn.Event).label, value: listTypesEn.Event},
    {label: dataListTypes.find((item) => item.value===listTypesEn.Recipe).label, value: listTypesEn.Recipe},
    {label: dataListTypes.find((item) => item.value===listTypesEn.ShopList).label, value: listTypesEn.ShopList},
    
  ]
  const filterStatusesData = 
  [
    //{label: 'הכל', value: 99},
    {label: 'הכל, בלי ארכיון', value: 98},
    {label: 'לא בוצעו', value: statusesEn.Not_done},
    {label: 'הושלמו', value: statusesEn.Done},
    {label: 'הועברו לארכיון', value: statusesEn.Archived},
    {label: 'הושלמו חלקית', value: statusesEn.Done_partially}
  ]
  const comboStyles = {

      control: (styles) => ({ ...styles, backgroundColor: filterButtonBackcolor, height: '38px', minWidth: '255px', color: 'blue', fontSize: '21px', textAlign: 'right', direction: 'rtl', boxShadow: '5px 4px 5px rgba(90, 90, 94, 0.6)' }),
      option: (styles, { data, isDisabled, isFocused, isSelected }) => {
        const color = '#7a769e';
        return {
          ...styles, /* backgroundColor: 'red', */ fontSize: '21px', fontWeight: '400', /* height: '30px', */
         
          /// BackColor of List
          //color: 'white',
          backgroundColor: isDisabled
                              ? undefined
                              : isSelected
                                ? 'data.color'
                                : isFocused
                                  ? color    // Items in list backColor on Active
                                  : undefined,
          color: isDisabled                 // Items in list ForeColor 
                    ? '#ccc'
                    : isFocused     //isSelected
                      ? 'white'  //isFocused        //chroma.contrast(color, 'white') > 2
                      : 'black',
                        // ? '#ccc'
                        // : 'white'
                    //: data.color,    // Items in  /*list ForColor
                    
          cursor: isDisabled ? 'not-allowed' : 'default',
          // Mouse Down colors
          ':active': {
            ...styles[':active'],
            fontSize: '21px',
            color: '#fff',                         /// Mouse Down ForeColor      
            backgroundColor: !isDisabled
                                ? isSelected
                                  ? '#fff'
                                  : '#3958b778'   /// Mouse Down BackColor
                                : undefined,
          },
        };
      },
      multiValue: (styles, { data }) => {
        const color = 'rgb(224, 222, 214)';
        return {
          ...styles,
          backgroundColor: color,
          color: 'blue',
          fontSize: '21px'
          /* width: '100px' */
        };
      },
      //** When multi selelct - What shown in choosen line */
      multiValueLabel: (styles, { data }) => ({
        ...styles,
        fontSize: '21px',
        color: '#1b06b7',   /// Selected items in row ForeColor
      }),
      multiValueRemove: (styles, { data }) => ({
        ...styles,
        fontSize: '21px',
        color: 'rgba(192, 124, 124, 0.51)',
        ':hover': {
          backgroundColor: '#3c6c31',
          color: 'white',
        },
      }),
  };



  // if (!isWithArchive)
  // {
  //    const filteredData = [...data].filter((item) => item.StatusID !== Number(statusesEn.Archived)); 
  //    data = filteredData;
  // }
  
  // Sorted array dynamically 
  const sortedProducts = useMemo(() => 
                          {
                            const filteredDataListType = setFilterListTypeQuery(data);

                            const filteredDataStatus = setFilterStatusQuery(filteredDataListType);

                            const filteredData = getDateFilter(filteredDataStatus);

                            var sorted = filteredData;

                            //changeVisibility(false, sorted);

                            /* Sorting */
                            switch (sortBy)
                            {
                              case 'list_type':
                                sorted = [...filteredData].sort((a, b) => a.ListTypeID - b.ListTypeID);
                                changeVisibility(false, sorted);
                                return sorted;

                              case 'title': 
                                sorted = [...filteredData].sort((a, b) => String(a.Title).localeCompare(String(b.Title)));
                                changeVisibility(false, sorted);
                                return sorted;

                              case 'date_due':
                                sorted = [...filteredData].sort((a, b) => (String(b.DateDue).localeCompare(String(a.DateDue))));
                                changeVisibility(false, sorted);
                                return sorted;

                              case 'date_update':
                              default:
                                sorted = [...filteredData].sort((a, b) => (String(b.LastUpdateDate).localeCompare(String(a.LastUpdateDate))));
                                changeVisibility(false, sorted);
                                return sorted;

                            }
                            

                            //** Filter by List Type */
                            function setFilterListTypeQuery(allData) 
                            {
                              var filters = [];
                              var result = [];

                              for (let i=0; i<currentFilterListTypeValue.length; i++)
                              {
                                const filterItem = currentFilterListTypeValue[i];
                                var data = [];

                                switch (filterItem.value)
                                {
                                  case listTypesEn.Reminder:
                                  case listTypesEn.Note:
                                  case listTypesEn.Task:
                                  case listTypesEn.Event:
                                  case listTypesEn.Work:
                                  case listTypesEn.Recipe:
                                  case listTypesEn.ShopList:
                                    data = allData.filter((item) => Number(item.ListTypeID) === filterItem.value);
                                    break;

                                  default:
                                    break;
                                } 

                                filters.push(data);

                              }

                              for (const data of filters)
                              {
                                result.push(...data);
                              }

                              if (filters.length===0)
                              {
                                result = allData;
                              }
                             
                           
                              return result;
                            }

                            //** Filter by List Type */
                            function setFilterStatusQuery(allData) 
                            {
                              var filters = [];
                              var result = [];
                              

                              for (let i=0; i<currentFilterStatusValue.length; i++)
                              {
                                const filterItem = currentFilterStatusValue[i];
                                var data = [];

                                switch (filterItem.value)
                                {
                                  case statusesEn.Not_done:
                                  case statusesEn.Done_partially:
                                  case statusesEn.Archived:
                                  case statusesEn.Done:
                                    data = allData.filter((item) => Number(item.StatusID) === filterItem.value);
                                    break;

                                  case 98:
                                    data = allData.filter((item) => Number(item.StatusID) !== statusesEn.Archived);
                                    break;

                                  // All
                                  case 99:
                                    //data = allData;
                                    break;

                                  default:
                                    break;
                                } 

                                filters.push(data);
                              }


                              for (const data of filters)
                              {
                                result.push(...data);
                              }

                              if (filters.length===0)
                              {
                                result = allData;
                              }

                           
                              return result;
                            }

                            function getDateFilter( allData )
                            {
                              var result = allData;


                              if (dateDueFrom || dateDueUntil)
                              {
                                // "a" comes before "c"
                                // console.log("a".localeCompare("c")); // -1 (or another negative number)
                                // // "c" comes after "a"
                                // console.log("c".localeCompare("a")); // 1 (or another positive number)
                                // // Strings are equal
                                // console.log("a".localeCompare("a")); // 0
                                if (dateDueFrom && dateDueUntil)
                                {
                                  const dateFrom = Globals.dateSetFormatLatin(new Date(dateDueFrom), false);
                                  const dateUntil = Globals.dateSetFormatLatin(new Date(dateDueUntil), false);
                                  result = allData.filter((item) => 
                                                    (
                                                      (String(item.DateDue).substring(0, 10).localeCompare(dateFrom) === 1)  &&  
                                                      (String(item.DateDue).substring(0, 10).localeCompare(dateUntil) === -1)
                                                    ) 
                                                    ||
                                                    (
                                                      (String(item.DateDue).substring(0, 10).localeCompare(dateFrom) === 0) ||
                                                      (String(item.DateDue).substring(0, 10).localeCompare(dateUntil) === 0)
                                                    ));
                                }
                                else if (dateDueFrom)
                                {
                                  const dateFrom = Globals.dateSetFormatLatin(new Date(dateDueFrom), false);
                                  result = allData.filter((item) => (String(item.DateDue).substring(0, 10).localeCompare(dateFrom) === 1) || (String(item.DateDue).substring(0, 10).localeCompare(dateFrom) === 0));
                                }
                                else if (dateDueUntil)
                                {
                                  const dateUntil = Globals.dateSetFormatLatin(new Date(dateDueUntil), false);
                                  result = allData.filter((item) => (String(item.DateDue).substring(0, 10).localeCompare(dateUntil) === -1) || (String(item.DateDue).substring(0, 10).localeCompare(dateUntil) === 0));
                                }
                                

                                setSortBy('date_due');

                                return result;
                              }


                              return result;
                            }

                          }, [data, sortBy, currentFilterListTypeValue, currentFilterStatusValue, dateDueFrom, dateDueUntil/* , changeVisibility */]);



  function handleChangeSort(text)
  {
    const panel = document.getElementById('divSort');
    panel.style.display = 'none';

    if (text === 'date_update')
    {
      setIsWithArchive(!isWithArchive);
    }

    var desc = "";
    switch (text) 
    {
      case "title":
        desc = 'כותרת';
        break;
      case "list_type":
        desc = 'סוג פריט';
        break;
      case "date_due":
        desc = 'תאריך ביצוע';
        break;
      case "date_update":
      default:
        desc = 'תאריך עדכון אחרון';
        break;
    }
    setSortBy(text);
    setSortByDesc(desc);
  }

  function handleFilterToday()
  {
    if (dateDueFrom || dateDueUntil || currentFilterListTypeValue.length>0 || currentFilterStatusValue.length>0)
    {
      setDateDueFrom("");
      setDateDueUntil("");
      setCurrentFilterListTypeValue([]);
      setCurrentFilterStatusValue([]);
    }
    else
    {
      var date = new Date();
      date = Globals.dateSetFormatLatin(date, false);
      setDateDueFrom(date);
      setDateDueUntil(date);
    }
    //changeVisibility(false);
  }

  //** Just for update 'selectedIndex' var */
  function handleChangeSelectListItem(itemObject, index)
  {
    isAddFromThisDevice = true;
    setSelectedIndex(index);
    onSelectedItem(itemObject);
  }

  // const getFilterQuery = (record) => 
  // {
  //   var result = (currentFilterListTypeValue.length === 0);


  //   if (result)
  //   {
  //     return true;
  //   }

  //   for (let i=0; i<currentFilterListTypeValue.length; i++)
  //   {
  //     const item = currentFilterListTypeValue[i];
      
  //     switch (item.value)
  //     {
  //       // Atchived
  //       case 96:
  //         return (record.StatusID===Number(statusesEn.Archived));

  //       // Completed
  //       case 95:
  //         return (record.StatusID===statusesEn.Done);

  //       // Partially completed
  //       case 94:
  //         return (record.StatusID===statusesEn.Done_partially);

  //       // To spacific date
  //       case 97:
  //         if (dateDueFrom)
  //         {
  //           const date = Globals.dateSetFormatLatin(new Date(dateDueFrom), false);
  //           return ((record.DateDue!=="") ? String(record.DateDue).substring(0, 10) === date : true);
  //         }
  //         else
  //         {
  //           return true;
  //         }

  //       // All
  //       case 99:
  //           return true;

  //       // All - WithOut archive
  //       case 98:
  //           return (record.StatusID!==statusesEn.Archived);

  //       case listTypesEn.Reminder:
  //       case listTypesEn.Note:
  //       case listTypesEn.Task:
  //       case listTypesEn.Event:
  //       case listTypesEn.Work:
  //       case listTypesEn.Recipe:
  //       case listTypesEn.ShopList:
  //         result = (record.ListTypeID === item.value);
  //         break;

  //       default:
  //         break;
  //     } 
  //   }

  //   return result;
  // }

  function handleChangeDateFromFilter(date)
  {
    if (currentFilterListTypeValue.length===0)
    {
      setCurrentFilterListTypeValue([]);
    }
    if (currentFilterStatusValue.length===0)
    {
      setCurrentFilterStatusValue([]);
    }

    if (date && date !== "")
    {
      setDateDueFrom(date);
    }
    else
    {
      setDateDueFrom(null);
    }
    //changeVisibility(false);
  }

  function handleChangeDateUntilFilter(date)
  {
    if (currentFilterListTypeValue.length===0)
    {
      setCurrentFilterListTypeValue([]);
    }
    if (currentFilterStatusValue.length===0)
    {
      setCurrentFilterStatusValue([]);
    }

    if (date && date !== "")
    {
      setDateDueUntil(date);
    }
    else
    {
      setDateDueUntil(null);
    }
    //changeVisibility(false);
  }

  function handleShowSortPanel()
  {
    const panel = document.getElementById('divSort');
    panel.style.display = (panel.style.display==='none') ? 'flex' : 'none';
  }

  function changeVisibility(isChangeVisibility = false, data)
  {
    if (isChangeVisibility)
    {
      setIsShowGrid(!isShowGrid);
    }

    const arrayColumns = [
                          {caption: 'מזהה', fieldName: 'NoteID', type: 'number', width: '100px', color: '#303033'}, 
                          {caption: 'כותרת', fieldName: 'Title', type: 'string', width: '320px', color: '#c73c20'},
                          {caption: 'תיאור', fieldName: 'Description', type: 'string', width: '400px', color: '#303033'},
                          {caption: 'ת. ביצוע', fieldName: 'DateDue', type: 'date', width: '200px', color: '#303033'},
                          {caption: 'סוג פריט', fieldName: 'ListTypeID', type: 'number', width: '160px', color: '#303033', lookupTable: dataListTypes},
                          {caption: 'סטטוס', fieldName: 'StatusID', type: 'number', width: '160px', color: '#303033', lookupTable: dataStatuses},
                          {caption: 'תגיות', fieldName: 'SubjectLabels', type: 'string', width: '230px', color: '#303033'},
                          {caption: 'ת. עדכון אחרון', fieldName: 'LastUpdateDate', type: 'date', width: '240px', color: '#303033'},
                          {caption: 'מזהה רשומה', fieldName: 'FirebaseID', type: 'string', width: '280px', color: '#303033'},
                        ];

    GridHandle.GridReset();

    setGridData(
      <GridHandle.GridWidget  data={data} title='ניהול פריטים' tableName='TBL_Notes' arrayColumns={arrayColumns} 
                              top='190px' left='150px' width='2080px' height='710px'  onChooseRowFuncName={handleOnChooseGridRow}  onSaveFuncName={onGridSaveFuncName} />
    );
  }

  async function onGridSaveFuncName( tableName, records)
  {
    var result = false;


    for (var i=0; i<records.length; i++)
    {
      const record = records[i];
      const values = {}; 
      values[record.fieldName] = record.value;

      if (record.value === 'deleted')
      {
        result = await FirebaseHandle.DeleteRecord(tableName, record.id);
        dataNotes = [...dataNotes].filter((item) => item.id !== record.id);
      }
      else
      {
        /// Check if record haz field 'FierebaseID' to find the record in Firebase
        if (record.itemObject && record.itemObject['FirebaseID'] === undefined)
        {
          const dataFound = await FirebaseHandle.GetQuerySync(tableName, "ID", "=", record.id)
                        .then((data) => 
                              {
                                return data;
                              })
                        .catch((error) => function() 
                              { 
                                console.error("Error updating record:", error);
                              });
          if (dataFound && dataFound.length > 0 && dataFound[0]['FirebaseID'] !== undefined)
          {
            record.id = dataFound[0]['FirebaseID'];
          }
        }
        
        result = await FirebaseHandle.UpdateField(tableName, record.id, values);
        
        if (tableName === 'TBL_Notes')
        {
          dataNotes = [...dataNotes].map((item) => (item.id === record.id) ? {...record.itemObject, [record.fieldName]: record.value} : item);
        }
      }
    
    }

  
    if (records.length>0)
    {
      if (result)
      {
          notifierRef.current.success("השמירה הצליחה");
      }
      else
      {
          notifierRef.current.alert("השמירה נכשלה");
      }
    }


    let newList;
    let newData;

    switch (tableName)
    {
      case 'TBL_Databases':
        newData = await FirebaseHandle.GetTableDataSync("TBL_Databases");
        newList = {...data, dataBaseTable: newData };
        break;

      case 'TBL_NotesChilds':
        newData = await FirebaseHandle.GetTableDataSync("TBL_NotesChilds");
        newList = {...data, dataChilds: newData };
        break;

      case 'TBL_ListTypes':
        newData = await FirebaseHandle.GetTableDataSync("TBL_ListTypes");
        newList = {...data, dataListTypes: newData }
        break;

      case 'TBL_Statuses':
        newData = await FirebaseHandle.GetTableDataSync("TBL_Statuses");
        newList = {...data, dataStatuses: newData }
        break;
      case 'TBL_Subjects':
        newData = await FirebaseHandle.GetTableDataSync("TBL_Subjects");
        newList = {...data, dataSubject: newData }
        break;

      case 'TBL_Notes':
      default:
        newData = await FirebaseHandle.GetTableDataSync("TBL_Notes");
        newList = {...data, dataNotes: newData }
    }
    
    //setData(newList);

    return newData;
  }

   //** After choose row in Grid - Open Order screen */
  async function handleOnChooseGridRow(record, tableName)
  {
    setIsShowGridForRestore(true);
    setIsShowGrid(false);

    handleChangeSelectListItem(record, selectedIndex);
  }


  

  return (
    
      <div style={{display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', height: '100%', padding: '0px', margin: '0px'}}>

        {/* Buttons, Filter panel, Sort panel */}
        <div style={{display: 'flex', flexDirection: 'row', gap: '0.8vw', width: '100%'}}>
          
          {/* Buttons, Filter panel  */}
          <div style={{display: 'flex', flexDirection: 'column', gap: '15px', width: '33.7vw', height: '14.0vh', marginRight: '30px', paddingLeft: '5px', paddingRight: '5px', direction: 'rtl', textAlign: 'right', border: '2px solid #fff', backgroundColor: filterPanelBackcolor}}>            {/* #212020 */}
            
            {/* Title, Change visibility */}
            <div style={{display: 'flex', flexDirection: 'row', gap: '2px', paddingRight: '5px', paddingLeft: '5px', paddingTop: '10px', justifyContent: 'space-between'/* , backgroundColor: 'yellow' */}}>
              <p style={{color: 'yellow', fontSize: '22px', fontWeight: '550', textAlign: 'center'}}>סינון נתונים</p>
              <button type='button' style={{height: '27px'}} onClick={(e) => changeVisibility(true, sortedProducts)}>שינויי תצוגה</button>
            </div>

            {/* Line 1 - ListType combi, dates */}
            <div style={{display: 'flex', flexDirection: 'row', gap: '2px', justifyContent: 'space-between', paddingLeft: '5px', paddingRight: '5px', direction: 'rtl', textAlign: 'right'/* , backgroundColor: 'yellow' */}}>
              <Select 
                    name="cmbListType"
                    value={currentFilterListTypeValue}
                    options={filterListTypeData} 
                    defaultValue={currentFilterListTypeValue}
                    isMulti                                                                                                        
                    closeMenuOnSelect={true}
                    onChange={(items) => setCurrentFilterListTypeValue(items)}
                    isClearable={true}
                    isRtl={true}
                    placeholder='סנן ע״פ סוג-פריט'
                    styles={comboStyles}/>
              <div style={{display: 'flex', gap: '7px', marginRight: '15px'}}>
                <label style={{color: filterPanelForeColor, fontSize: '19px', alignSelf: 'center'}}>מתאריך:</label>
                <input id="txt_dateDueFrom"  type="date" value={dateDueFrom} style={{width: '150px', height: '39px', backgroundColor: filterButtonBackcolor}} onChange={(e) => handleChangeDateFromFilter(e.target.value)}></input>
              </div>
              <div style={{display: 'flex', gap: '7px'}}>
                <label style={{color: filterPanelForeColor, fontSize: '19px', paddingRight: '20px', alignSelf: 'center'}}>עד:</label>
                <input id="txt_dateDueUntil" type="date" value={dateDueUntil} style={{width: '150px', height: '39px', backgroundColor: filterButtonBackcolor}} onChange={(e) => handleChangeDateUntilFilter(e.target.value)}></input>
              </div>
            </div>

            {/* Line 2 - Status combo, Text Search, Today button */}
            <div style={{display: 'flex', flexDirection: 'row', gap: '2px', justifyContent: 'space-between', paddingLeft: '5px', paddingRight: '5px', direction: 'rtl', textAlign: 'right'}}>
              <Select 
                    name="statuses"
                    value={currentFilterStatusValue}
                    options={filterStatusesData} 
                    defaultValue={currentFilterStatusValue}
                    isMulti                                                                                                        
                    closeMenuOnSelect={true}
                    onChange={(items) => setCurrentFilterStatusValue(items)}
                    isClearable={true}
                    isRtl={true}
                    placeholder='סנן ע״פ סטטוס'
                    styles={comboStyles}/>
              {/* <label style={{color: filterPanelForeColor, fontSize: '19px', alignSelf: 'center'}}>חפש טקסט:</label> */}
              {/* Search */}
              <input type='text'  value={searchText} 
                                  placeholder='הקלד טקסט לחיפוש'  
                                  onChange={(e) => setSearchText(e.target.value)}  
                                  style={{fontSize: '21px', width: '200px', height: '38px', marginRight: '75px', backgroundColor: filterButtonBackcolor}}></input>     
                                  {/* backgroundColor: 'rgba(113, 150, 187, 0.5)'}}> */}
              <button type='button' style={{marginRight: '40px', justifyContent: 'end'}} onClick={(e) => handleFilterToday()}>{(dateDueFrom || dateDueUntil || currentFilterListTypeValue.length>0 || currentFilterStatusValue.length>0) ? 'נקה סינון' : 'רק להיום'}</button>
            </div>
          </div>

          {/* Sort panel */}
          <div id="divSort" style={{display: 'none', flexDirection: 'column', gap: '15px', width: '33.7vw', height: '8.5vh', marginRight: '30px', paddingBottom: '30px', paddingTop: '5px', direction: 'rtl', border: '2px solid #fff', backgroundColor: filterPanelBackcolor}}> 
              <p style={{color: 'yellow', fontSize: '22px', fontWeight: '550', alignSelf: 'center'}}>מיון נתונים ע״פ</p>
              <div style={{display: 'flex', flexDirection: 'row', gap: '15px', justifyContent: 'start', paddingLeft: '15px', paddingRight: '15px', direction: 'rtl', textAlign: 'right'/* , backgroundColor: 'green' */}}>
                <button type='button' style={{backgroundColor: filterButtonBackcolor}} onClick={(e) => handleChangeSort('title')}>כותרת</button>
                <button type='button' style={{backgroundColor: filterButtonBackcolor}} onClick={(e) => handleChangeSort('date_due')}>תאריך ביצוע</button>
                <button type='button' style={{backgroundColor: filterButtonBackcolor}} onClick={(e) => handleChangeSort('date_update')}>תאריך עדכון אחרון</button>
                <button type='button' style={{backgroundColor: filterButtonBackcolor}} onClick={(e) => handleChangeSort('list_type')}>סוג פריט</button>
              </div>
          </div>
        </div>


        { isShowGrid && gridData }


        {/* List of items */}  
        { !isShowGrid &&
              <div style={{display: 'flex', flexDirection: 'column', gap: '10px', width: '34.0vw'}}>
                
                {/* List of item */}
                <div className="accordion" style={{}}>
                  <ul className='list_menu' key="friend-list">
                  {
                    sortedProducts
                              .filter((item) => 
                                  (String(searchText).trim() !== '')  
                                  ? ((String(item.Title).indexOf(searchText)>-1) || (String(item.Description).indexOf(searchText)>-1))
                                  : true
                              )
                              .map((item, index) => 
                              (
                                <ListDataItem   index={index}
                                                itemObject={item}
                                                selectedIndex={selectedIndex}
                                                selectedItem={selectedItem}
                                                onSelectedItem={handleChangeSelectListItem}
                                                onSaveData={onSaveData}
                                                key={index} >
                                    {item.Description}
                                </ListDataItem>
                              ))
                  }
                  </ul>
                </div>
              
                {/* Footer */}
                <div style={{display: 'flex', flexDirection: 'row', gap: '10px', justifyContent: 'space-between', width: '33.7vw', marginRight: '30px', fontSize: '22px'}}>
                  <label style={{direction: 'rtl', textAlign: 'right'}}>
                      <span style={{color: 'black'}}>מס׳ פריטים:</span>  
                      &nbsp;
                      <span style={{color: 'yellow', fontWeight: '500px'}}>
                                        {sortedProducts
                                                      .filter((item) => 
                                                        (String(searchText).trim() !== '')  
                                                        ? ((String(item.Title).indexOf(searchText)>-1) || (String(item.Description).indexOf(searchText)>-1))
                                                        : true
                                                      ).length}
                      </span>
                  </label>
                  {/* &nbsp;&nbsp; */}
                  <label style={{direction: 'rtl', textAlign: 'right'}}>
                      <span style={{color: 'black'}}>ממויין ע״פ: </span>  
                      &nbsp;
                      <span style={{color: 'white', fontWeight: '500px'}}>{sortByDesc}</span>  
                      {/* <span style={{color: 'white', fontWeight: '700px'}}>{(currentFilterStatusValue.findIndex((item) => item.value === 98) === -1 ? 'עם ארכיון' : 'ללא ארכיון')}</span>   */}
                  </label>
                  <button type='button' style={{height: '27px', backgroundColor: filterPanelBackcolor, color: filterPanelForeColor}} onClick={(e) => handleShowSortPanel()}>שינויי מיון</button>
                </div>
              </div>
        }

      </div>
      
  );

                       

}


function ListDataItem({index, selectedIndex, itemObject, selectedItem, onSelectedItem, onSaveData, children})  
{
  const [isOpen, setIsOpen] = useState(false);
  // const choosenObjectBackColor = "rgba(69, 69, 69, 0.65)";         //var(--color-panel_5);
  // const choosenObjectForeColor = "#fefeff";
 
 
  const isSelected = (selectedItem?.NoteID === itemObject.NoteID); 

  var style = null;
  var gradientColor = '';
  var color = '#3f3d3d';
  // var color = '#c4c3c9';
  if (itemObject['CardBackColor'] !== null && itemObject['CardBackColor'] !== undefined && itemObject.CardBackColor !== '')
  {
    gradientColor = Globals.getGradientColorByListType(itemObject.ListTypeID);
    style = { backgroundImage: gradientColor, color: color };
  }
 
  var listTypeDesc = dataListTypes.find((item) => item.value===itemObject.ListTypeID);
  if (listTypeDesc)
  {
    listTypeDesc = listTypeDesc.label;
  }
  else
  {
    listTypeDesc = '';
  }


  // async function handleBackColor()
  // { 
  //   var cardBackColor = itemObject.CardBackColor;
  //   if (cardBackColor==='')
  //   {
  //     cardBackColor = Globals.getColorByListType(itemObject.ListTypeID);
  //   }
  //   else
  //   {
  //     cardBackColor = '';
  //   }
    
  //   const values = { CardBackColor: cardBackColor };
    
  //   /** TODO: */
  //   const result = false;   //await FirebaseHandle.UpdateField("TBL_Notes", itemObject.FirebaseID, values);
          
  //   if (result)
  //   {
  //     const index = dataNotes.findIndex(task => task.NoteID === itemObject.NoteID);
  //     const newArray = [...dataNotes];
  //     newArray[index] = {...itemObject, ...values}; 
  //     dataNotes = newArray;
  //     /// Refresh Note data table
  //     await onSaveData(itemObject, false);
  //   }
    
  // }



  return(
   
    <li
        key={index} 
        href="#list_item"
        className={`list_item ${ isSelected ? "open" : ""}`} 
        style={style} 
        onClick={() => onSelectedItem(itemObject, index)}>
        {/* onDoubleClick={handleBackColor} > */}

        <div style={{width: '100%', display: 'flex', flexDirection: 'column', gap: '0px', justifyContent: 'space-between'/* , backgroundColor: (isSelected ? choosenObjectBackColor : 'transparent' )*/}}>

          <div style={{display: 'flex', flexDirection: 'row', gap: '10px'}}>
            <p className='number'>{(index < 9) ? `0${index+1}` : index+1}</p>
            
            <div style={{width: '100%', display: 'flex', flexDirection: 'row', gap: '0px', justifyContent: 'space-between'}}>
              <p className='title' style={{textDecoration: (itemObject.StatusID===statusesEn.Done_partially || itemObject.StatusID===statusesEn.Done) ? 'line-through' : 'none'}}>{itemObject.Title}</p> 
                                           {/* color: (isSelected ? choosenObjectForeColor : null) */}
              { children !== '' &&
                  <button type="button" style={{width: '25px', height: '15px', backgroundColor: '#ffffffc8'}} className='icon' 
                                                    onClick={(e) => 
                                                    {
                                                      e.stopPropagation();
                                                      setIsOpen(!isOpen);
                                                    }}>
                      { isOpen ? '-' : '+' }
                  </button>
              }
            </div>
          </div>

          
          <p style={{fontSize: '16px', textAlign: 'right', direction: 'rtl', paddingRight: '36px', 
                     paddingBottom: ((itemObject.DateDue!=='') ? '0px' : '18px'), 
                     /* backgroundColor: (isSelected ? choosenObjectBackColor : 'transparent'), */
                     color: color /* (isSelected ? choosenObjectForeColor : 'transparent') */ }}>
            {
              ((itemObject.DateDue!=='') ? Globals.dateSetFormatHebrew(itemObject.DateDue) + ' - ' + Globals.getRelativeDayTitle(itemObject.DateDue) : '' ) 
            }
            <span style={{color: '#312ece', fontWeight: '500'}}>{", " + listTypeDesc}</span>
          </p>
          
        </div> 

      {isOpen && children !=='' &&
          <textarea readOnly='true' className='content-box' >{children}</textarea>
      }
    </li>
  );

}


function NoteScreen({ selectedItem, onSelectedItem, onSaveData, onSaveLookup }) 
{
    /// Handle Controls States values
    const [noteID, setNoteID] = useState(selectedItem?.NoteID || '');
    const [title, setTitle] = useState(selectedItem?.Title || '');
    const [desc, setDesc] = useState(selectedItem?.Description || '');
    const [typeListID, setTypeListID] = useState(selectedItem?.ListTypeID || listTypesEn.Task);
    const [statusID, setStatusID] = useState(selectedItem?.StatusID || statusesEn.Not_done);
    const [firebaseID, setFirebaseID] = useState(selectedItem?.FirebaseID || '');
    const [dateDue, setDateDue] = useState(selectedItem?.DateDue || Date().toLocaleString('en-IL', { timeZone: 'Asia/Jerusalem' }).replace(', ', 'T'));
    const [subjects, setSubjects] = useState([]);
    const [lastUpdate, setLastUpdate] = useState(selectedItem?.LastUpdateDate);
    const [cardBackColor, setCardBackColor] = useState('');
    const [subjectsArray, setSubjectsArray] = useState(null);
    
    /// Handle Sub Tasks / Lookups
    const [saveMode, setSaveMode] = useState((selectedItem?.NoteID===0) ? saveModeEn.INSERT : saveModeEn.UPDATE);
    const [firstSubTasks, setFirstSubTasks] = useState(selectedItem?.SubTasks || []);
    const [selectedObject, setSelectedObject] = useState(selectedItem);
    const [showSubTasksScreen, setShowSubTasksScreen] = useState(false);
    const [showLookupScreen, setShowLookupScreen] = useState(false);
    const [lookupTitle, setLookupTitle] = useState(false);
    const [lookupTableName, setLookupTableName] = useState(false);
    const [lookupData, setLookupData] = useState(false);



    var keepSubs = [];
    
    //** Start of the Sub-Tasks input */
    var subTasks = selectedObject['SubTasks']!==undefined ? selectedObject['SubTasks'] : [];
    const addRow = () => {
      const id = newRowId();
      updateSons(selectedObject.FirebaseID, [...subTasks, { id: id,  FirebaseID: id, NoteID: selectedObject.NoteID, IsDone: false, Title: "" }]);
      handleScrollToControl();
    };
    const deleteRow = (id) => {
      updateSons(selectedObject.FirebaseID, subTasks.filter((subTask) => subTask.FirebaseID !==id));
    };
    const toggleChecked = (id) => 
    {
      updateSons(selectedObject.FirebaseID, subTasks.map((subTask) => (subTask.FirebaseID === id ? { ...subTask, IsDone: !subTask.IsDone } : subTask)));
    };
    const updateText = (id, value) => 
    {
      updateSons(selectedObject.FirebaseID, subTasks.map((subTask) => (subTask.FirebaseID === id ? { ...subTask, Title: value } : subTask)))
    };
    const targetControlRef = useRef(null);
    const handleScrollToControl = () => 
    {
      if (targetControlRef && targetControlRef.current)
      {
        // Smoothly scroll the container to make the target control visible
        targetControlRef.current?.scrollIntoView({
          behavior: 'smooth', 
          flexible: true,
          block: 'nearest', // Aligns element within the scrollable area
        });
        // Scroll manuali
          // Moves the inner scrollbar down by 100 pixels
          //targetControlRef.current.scrollTop = 30;
          //targetControlRef.current.scrollTop = targetControlRef.current.scrollHeight;
        }
    };
    //** End of the Sub-Tasks input */

    isAddFromThisDevice = true;


    const updateSons = (id, newSons) => 
                       {
                          if (saveMode === saveModeEn.UPDATE)
                          {
                            dataNotes  = dataNotes.map((note) => (note.FirebaseID === id ? {...note, SubTasks: newSons } : note))
                            const item = dataNotes.find((c) => c.FirebaseID === id);
                            setSelectedObject(item);
                          }
                          else
                          {
                            const item = { ...selectedObject, SubTasks: newSons };
                            setSelectedObject(item);
                          }
                       };
    

    
    // Add field 'SubTasks' to Object
    if (selectedObject['SubTasks'] === undefined)
    {
      setSelectedObject(  {...selectedObject, SubTasks: []} );
    }
    
    
    const comboStyles = {      /* StylesConfig<ColourOption, true> */

      control: (styles) => ({ ...styles, backgroundColor: 'rgb(254, 254, 255)', height: '30px', minWidth: '220px', color: 'blue', fontSize: '27px', textAlign: 'right', fontWeight: '500', direction: 'rtl' }),
      option: (styles, { data, isDisabled, isFocused, isSelected }) => 
      {
        const color = '#7a769e';
        return {
          ...styles, /* backgroundColor: 'red', */ fontSize: '21px'/* , height: '30px' */,
         
          /// BackColor of List
          //color: 'white',
          backgroundColor: isDisabled
                              ? undefined
                              : isSelected
                                ? 'data.color'
                                : isFocused
                                  ? color    // Items in list backColor on Active
                                  : undefined,
          color: isDisabled                 // Items in list ForeColor 
                    ? '#ccc'
                    : isFocused     //isSelected
                      ? 'white'  //isFocused        //chroma.contrast(color, 'white') > 2
                      : 'black',
                        // ? '#ccc'
                        // : 'white'
                    //: data.color,    // Items in  /*list ForColor
                    
          cursor: isDisabled ? 'not-allowed' : 'default',
          // Mouse Down colors
          ':active': {
            ...styles[':active'],
            color: '#fff',                         /// Mouse Down ForeColor      
            backgroundColor: !isDisabled
                                ? isSelected
                                  ? '#fff'
                                  : '#3958b778'   /// Mouse Down BackColor
                                : undefined,
          },
        };
      },
      multiValue: (styles, { data }) => {
        const color = 'rgb(224, 222, 214)';
        return {
          ...styles,
          backgroundColor: color,
          color: 'blue'
          /* width: '100px' */
        };
      },
      multiValueLabel: (styles, { data }) => ({
        ...styles,
        color: '#1b06b7',   /// Selected items in row ForeColor
      }),
      multiValueRemove: (styles, { data }) => ({
        ...styles,
        color: 'rgba(192, 124, 124, 0.51)',
        ':hover': {
          backgroundColor: '#3c6c31',
          color: 'white',
        },
      }),
    };

   
    /// First time after change item
    if (f_update_mode === 0 || f_update_mode === 4)
    {
      f_update_mode = 1;
      setSubjects(null); // Clears the component statestart
      setSubjectsArray(null);
      setTitle(selectedItem?.Title);
      setDesc(selectedItem?.Description);
      setNoteID(selectedItem?.NoteID);
      if (saveMode === saveModeEn.INSERT)
      {
        setTypeListID(listTypesEn.Task);
        setStatusID(statusesEn.Not_done);
        setCardBackColor('');
      }
      else
      {
        setTypeListID(selectedItem.ListTypeID);
        setStatusID(selectedItem?.StatusID);
        if (selectedItem['CardBackColor']!==null && selectedItem['CardBackColor']!==undefined && selectedItem['CardBackColor']!=='')
        {
          setCardBackColor(Globals.getColorByListType(selectedItem.ListTypeID));
        }
      }
      
      setFirebaseID(selectedItem.FirebaseID);
      setDateDue(selectedItem.DateDue);
      setSubjects(selectedItem.SubjectLabels);
      setLastUpdate(selectedItem.LastUpdateDate);
      
      setSaveMode((selectedItem?.NoteID===0) ? saveModeEn.INSERT : saveModeEn.UPDATE);
      setFirstSubTasks(selectedItem?.SubTasks || []);
      setSubjectsArray(Globals.seperatedStringToLookupObject(selectedItem.SubjectLabels, dataSubject));
      setSelectedObject( selectedItem );
      // if ( selectedItem['SubTasks'] !== undefined && selectedItem.SubTasks.length > 0)
      // {
      //     setShowSubTasksScreen(true);
      // }
    }


  


    async function handleDelete(e)
    {
      setSaveMode(saveModeEn.DELETE);

      await saveObject(e, saveModeEn.DELETE);
    }

    async function saveObject(event, modeSave )
    { 
      event.preventDefault();

      var save = saveMode || saveModeEn.UPDATE;

      if (isNaN(modeSave) === false && modeSave !== null)
      {
        save = modeSave;
      }

      var message = '';
      var result = null;
      isAddFromThisDevice = true;
      
      var values = selectedObject;

      
      // Remove Temperary field 'SubTasks' before Save action
      keepSubs = selectedObject["SubTasks"];
      if (values['SubTasks'] !== undefined)
      {
        const { SubTasks, ...newArrayMe } = values;
        values = newArrayMe;
      }


      switch (save)
      {
        case saveModeEn.INSERT:
          values = await valuesToObject(values);

          values.FirebaseID='';
          const dataDB = await FirebaseHandle.GetQuerySync('TBL_Databases', 'FirebaseID', "=", dataBaseTable[0].FirebaseID);
          let noteID;
          if (dataDB && dataDB.length > 0)
          {
            noteID = Number(dataDB[0].NumeratorNotesID)+1;
          }
          else
          {
            noteID = dataBaseTable[0].NumeratorNotesID+1;
          }
          values['NoteID'] = noteID;
          selectedObject.NoteID = noteID;
          selectedItem.NoteID = noteID;

          const funcWhenUpdate = FirebaseHandle.getFuncWhenUpdate();
          FirebaseHandle.setFuncWhenUpdate(null);
          isAddFromThisDevice = true;

          result = await FirebaseHandle.InsertRecord("TBL_Notes", values);
          
          if (result==='')
          {
            message = "שגיאה בהוספת הפריט!";
            notifierRef.current.alert(message);
            return false;
          }

          /// Save the Sub-Task
          result = await saveSubTasks();

          //** Update field 'NumeratorNotesID' in main db */
          result = await FirebaseHandle.UpdateField('TBL_Databases', dataBaseTable[0].FirebaseID, {NumeratorNotesID: noteID});

          FirebaseHandle.setFuncWhenUpdate(funcWhenUpdate);

          if (result)
          {
            dataBaseTable[0].NumeratorNotesID = noteID;
            const newArray = [...dataNotes];
            const index = newArray.findIndex(task => task.NoteID === selectedObject.NoteID);
            selectedObject.LastUpdateDate = values.LastUpdateDate;
            selectedObject.FirebaseID = values.FirebaseID;
            selectedItem.FirebaseID = values.FirebaseID;
            newArray[index] = {...selectedObject}; 
            //newArray.push({...selectedObject});
            dataNotes = newArray;
            const objUpdated = selectedObject;    //dataNotes.find((item) => item.NoteID === noteID);
            if (objUpdated)
            {
              message = `הפריט נוסף בהצלחה! (${objUpdated?.NoteID.toLocaleString()})`;
            }
          }
          else
          {
            message = "שגיאה בהוספת הפריט!";
          } 
          break;

        case saveModeEn.UPDATE:
          values = await valuesToObject(values);

          const funcWhenUpdate2 = FirebaseHandle.getFuncWhenUpdate();
          FirebaseHandle.setFuncWhenUpdate(null);

          result = await FirebaseHandle.UpdateRecord("TBL_Notes", selectedObject.FirebaseID, values);
          
          /// Save the Sub-Task
          result = await saveSubTasks();

          FirebaseHandle.setFuncWhenUpdate(funcWhenUpdate2);

          if (result)
          {
            const newArray = [...dataNotes];
            const index = newArray.findIndex(task => task.NoteID === selectedObject.NoteID);
            newArray[index] = {...selectedObject}; 
            dataNotes = newArray;
            const objUpdated = dataNotes.find((item) => item.NoteID === selectedObject.NoteID);
            if (objUpdated)
            {
              message = `עידכון הפריט עבר בהצלחה! (${objUpdated?.NoteID.toLocaleString()})`;
            }
          }
          else
          {
            message =  "שגיאה בעידכון הפריט!";
          } 
          break;

        case saveModeEn.DELETE:
          const funcWhenUpdate3 = FirebaseHandle.getFuncWhenUpdate();
          FirebaseHandle.setFuncWhenUpdate(null);

          result = await FirebaseHandle.DeleteRecord("TBL_Notes", selectedObject.FirebaseID);
          //result = await FirebaseHandle.DeleteRecord("TBL_Reminders", selectedObject.FirebaseID);
          
          result = await deleteSubTasks(true);

          FirebaseHandle.setFuncWhenUpdate(funcWhenUpdate3);

          if (result)
          {
            selectedItem.SubTasks = [];
            selectedObject.SubTasks = [];
            //setSelectedObject(selectedObject);
             // Predicate function: removes the item matching the given ID
            const handleRemove = (idToRemove) => {
              return ([...dataNotes].filter(item => item.NoteID !== idToRemove));
            };
            dataNotes = handleRemove(selectedObject.NoteID);
            message = "הפריט נמחק בהצלחה";
          }
          else
          {
            notifierRef.current.alert("שגיאה בפעולת המחיקה!");
          } 
          break;

        default:
          break;
      }


      // Add back the field 'SubTaasks' to object (removed before save to 'TBL_Notes' table)
      if (values['SubTasks'] === undefined)
      {
        values['SubTasks'] = keepSubs;
        setSelectedObject( {...selectedObject, SubTasks: keepSubs} );
      }

      /// Refresh Note data table
      await onSaveData([dataNotes, dataChilds], selectedObject, true, save);

      /// After Refresh records, Point to the Updated note
      if (save === saveModeEn.INSERT || save === saveModeEn.UPDATE)
      {
          onSelectedItem(selectedObject);
      }
      else{
          onSelectedItem(null);
      }

      if (message.trim() !== '')
      {
          notifierRef.current.success(message);
      }


    }
    
    async function saveSubTasks() 
    {
      var result = true;
      var values = selectedObject;

      isAddFromThisDevice = true;

      /// Add back the field 'SubTaasks' to object
      if (values['SubTasks'] === undefined)
      {
        setSelectedObject( {...values, SubTasks: keepSubs} );
      }

      if (firstSubTasks.length === 0 && values.SubTasks.length===0)
      {
        return result;
      }

      /// Checks if at least one item is missing
      if (firstSubTasks.length === values.SubTasks.length)
      {
        // Checks if at least one item is missing
        const isMissing1 = firstSubTasks.some((item) => !values.SubTasks.some((e) => e.Title === item.Title) || 
                                                        !values.SubTasks.some((e) => e.IsDone === item.IsDone && e.FirebaseID === item.FirebaseID));
        const isMissing2 = values.SubTasks.some((item) => !firstSubTasks.some((e) => e.Title === item.Title) || 
                                                          !firstSubTasks.some((e) => e.IsDone === item.IsDone && e.FirebaseID === item.FirebaseID))
        if (!isMissing1 && !isMissing2)
        {
          return result;
        }
      }

      /// Set All SubTasks with parent 'NoteID'
      values.SubTasks.map((item) => item.NoteID = selectedObject.NoteID);
      //setSelectedObject(values);


      //** Delete the Old record in Update mode. 
      //** The object 'selectedObject' with return from this func, without the SubTasks records not be delete
      result = await deleteSubTasks(false);

      if (!result)
      {
        notifierRef.current.alert("שיאה בעידכון פעיליות");
      }

      /// selectedObject return without the duplicate items - Just Save the NEW records
      for (let i = 0; i < selectedObject.SubTasks.length; i++)
      {
          const item = selectedObject.SubTasks[i];
          item.Title = item.Title.trim();
          result = await FirebaseHandle.InsertRecord("TBL_NotesChilds", item);
          if (result)
          {
            dataChilds = [...dataChilds, item];
          }
      }

      values.SubTasks = keepSubs;
      selectedObject.SubTasks = keepSubs;
      
      var newArray = [...dataNotes];
      const index = newArray.findIndex(task => task.NoteID === selectedObject.NoteID);
      if (index > -1)
      {
        newArray[index] = {...values, SubTasks: values.SubTasks }; 
      }
      dataNotes = newArray;


      if (!result)
      {
        notifierRef.current.alert("שגיאה בעידכון פעיליות!");
      }


      return result;
    }

    ///** Delete the Old record in Update mode */
    //** The object 'selectedObject' with return from this func, without the SubTasks records must be delete
    async function deleteSubTasks(isDeleteAnyWay) 
    {
      var result = true;
      
      /// Delete Old record
      var dataFromDB = await FirebaseHandle.GetQuerySync("TBL_NotesChilds", "NoteID", '=', selectedObject.NoteID);
      
      for (let i = 0; i < dataFromDB.length; i++) 
      {
          const sub = dataFromDB[i];
          var pos = selectedObject.SubTasks.findIndex((item) => item.Title === sub.Title && item.FirebaseID === sub.FirebaseID && item.IsDone === sub.IsDone);
          if (pos> -1)
          {
            selectedObject.SubTasks = selectedObject.SubTasks.filter((item) => !(item.Title === sub.Title  && item.FirebaseID === sub.FirebaseID && item.IsDone === sub.IsDone));
            if (!isDeleteAnyWay)
            {
              dataFromDB = dataFromDB.filter((item) => !(item.Title === sub.Title  && item.FirebaseID === sub.FirebaseID && item.IsDone === sub.IsDone));
              i -= 1;
            }
          }
      }

      for (let i = 0; i < dataFromDB.length; i++) 
      {
        const item = dataFromDB[i];
        result = await FirebaseHandle.DeleteRecord("TBL_NotesChilds", item.FirebaseID);
      }
      
      //** Delete the OLD records for NoteiD */
      dataChilds = dataChilds.filter((item) => item.NoteID !== selectedObject.NoteID);
      
      setSelectedObject(selectedObject);

      if (!result)
      {
        notifierRef.current.alert("שגיאה במחיקת פעיליות!");
      }


      return result;
    }

    async function valuesToObject( values )
    {
      values['Title'] = String(title).trim();
      values['Description'] = String(desc).trim();
      values['ListTypeID'] = Number(typeListID);
      values['StatusID'] = Number(statusID);
      values['DateDue'] = String(dateDue).replace('T', ' ');
      values['FirebaseID'] = firebaseID;
      values['SubjectLabels'] = subjects;
      values['CardBackColor'] = cardBackColor;
      values['CreateUserID'] = FirebaseHandle.G_UserID;
  
      selectedObject['Title'] = String(title).trim();
      selectedObject['Description'] = String(desc).trim();
      selectedObject['ListTypeID'] = Number(typeListID);
      selectedObject['StatusID'] = Number(statusID);
      selectedObject['DateDue'] = String(dateDue).replace('T', ' ');
      selectedObject['FirebaseID'] = firebaseID;
      selectedObject['SubjectLabels'] = subjects;
      selectedObject['CardBackColor'] = cardBackColor;
      selectedObject['CreateUserID'] = FirebaseHandle.G_UserID;

      return values;
    }

    function handleSubjectsChange(e)
    {
      setSubjectsArray(e);
      /// Transfer from combo objects to seperated string
      const result = Globals.lookupObjectToSeperatedString(e);
      setSubjects(result);
    }
  
    function handleShowSubTasksScreen()
    {
      setShowSubTasksScreen(!showSubTasksScreen);
    }

    function handleAddSubLine()
    {
      f_update_mode = 1;
      const noteChildbject = NoteChild();
      noteChildbject.Title = 'שורה חדשה';
      noteChildbject.IsDone = false;
      // const newLine =     //CreateSubNewline('שורה חדשה', false, null, subObjectsList.length, selectedItem);
      //         <CreateSubNewline 
      //                       key={subObjectsList.length}
      //                       itemObject={selectedItem}
      //                       defaultTitle={'שורה חדשה'} 
      //                       defaultIsDone={false} 
      //                       onDeleteLine={null} 
      //                       lineIndex={subObjectsList.length} />
      //setSubObjectsList([...subObjectsList, noteChildbject]);

      //return newLine
    };

    function handleLookupItemsChange(title, tableName, data)
    {
      setLookupTitle(title);
      setLookupTableName(tableName);
      setLookupData(data);

      setShowLookupScreen(true);
    }

    function handleSaveLookup()
    {
      onSaveLookup("TBL_Subjects", dataSubject);
    }

    function handleBackColor()
    {
   
      if (cardBackColor==='')
      {
        setCardBackColor(Globals.getColorByListType(selectedItem.ListTypeID));
      }
      else
      {
        setCardBackColor('');
      }
  
    }



    return (
        <form className="form_note_screen">
          
          <div className='div_items_fields'>

            <div className='div_items_fields1'>
            <input  id='txtTitle' type='text' autoFocus='true' 
                    value={title} 
                    placeholder='הקלד כותרת'  
                    style={{/* fontFamily: 'Verdana, sans-serif', */ fontSize: '22px', fontWeight: '500.99'}}  
                    onChange={(e) => setTitle(e.target.value)}/>

              <textarea id='txtDesc'  name='txtDesc'  
                        value={desc}  
                        placeholder='הקלד הערות'  
                        style={{fontSize: '21px', fontWeight: '400', height: '100%', lineHeight: "1.28"}} 
                        onChange={(e) => setDesc(e.target.value)}>
              </textarea>
            </div>

            <div className='div_items_fields2'>

              {/* /// Buttons */}
              <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-between'}}>
                <div style={{display: 'flex', flexDirection: 'row', gap: '16px', justifyContent: 'space-evenly', width: '80%'}}>
                  <button type='button' style={{}} onClick={(e) => handleShowSubTasksScreen()}>פעילות</button>
                  <button type='button' style={{}} onClick={(e) => handleAddSubLine()}>תמונות</button>
                  <button type='button' style={{}} onClick={(e) => handleBackColor()}>{(cardBackColor==='') ? 'תן צבע' : 'הסר צבע'}</button>
                </div>
                <label style={{fontSize: '19px', alignSelf: 'end'}}>מזהה: {noteID}</label>
              </div>
             
              {/* ListType, Status combos */}
              <div style={{display: 'flex', flexDirection: 'row', rowGap: '6px', justifyContent: 'space-between'}}>
                <Globals.FieldInScreen  captionText="סוג פריט"  fieldID="txt_typeListID" 
                  control={<Globals.FillCombox id="txt_typeListID"  data={dataListTypes} defaultValue={typeListID} style={{width: '250px', fontSize: '19px'}} onChangeFunc={setTypeListID}/>}
                />

                <Globals.FieldInScreen  captionText="מצב פריט"  fieldID="txt_statusID"
                  control={<Globals.FillCombox id="txt_statusID" data={dataStatuses}  defaultValue={statusID}   style={{width: '250px', fontSize: '19px'}} onChangeFunc={setStatusID}/>}
                />
              </div>

              <Globals.FieldInScreen  captionText="בחר תאריך יעד"  fieldID="txt_dateDue"
                control={<input id="txt_dateDue" name="txt_dateDue" type="datetime-local" value={dateDue} style={{width: '250px'}} onChange={(e) => setDateDue(e.target.value)}></input>}
              />

              <div style={{display: 'flex', flexDirection: 'row', gap: '5px', justifyContent: 'space-between', alignItems: 'center', width: '100%'}}>
                <Globals.FieldInScreen  captionText="תגים"  fieldID="subjects" captionStyle={{width: '95%'}}
                  control={
                    <Select 
                      name="subjects"
                      value={subjectsArray}
                      options={dataSubject} 
                      defaultValue={subjectsArray}
                      isMulti 
                      closeMenuOnSelect={false} 
                      onChange={(e) => handleSubjectsChange(e)}
                      isClearable={true}
                      isRtl={true}
                      placeholder= "בחר/י מילות מפתח"
                      styles={comboStyles}/>}/>
                <button type='button'  style={{width: '12px', height: '38px', alignSelf: 'AlignLeft', marginTop: '25px'}} onClick={(e) => handleLookupItemsChange('תגים', 'TBL_Subjects', dataSubject)}>+</button>
              </div>

              <hr/>
              
              {/* Main Rows Div */}
              <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', position: 'relative', overflowY: "auto", width: '100%', height: '98%', paddingTop: "5px"}}>

                <p style={{color: 'yellow', fontSize: '22px', fontWeight: '600px', textAlign: 'center', width: '100%', paddingBottom: '2px'}}>פעילויות</p>

                {/* Fields Rows entry */}
                <div style={{ display: "flex", flexDirection: "column", gap: '8px', paddingBottom: '10px', width: '100%', height: '100%', overflowY: "auto", boxSizing: 'border-box' }}>
                  {subTasks.map((item, index) => 
                  (
                    <div
                        key={item.FirebaseID}
                        style={{
                          display: "flex",
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 10,
                          padding: "7px 7px",
                          background: "#F7F5F1",
                          // border: "1px solid #343333",
                          borderRadius: 7,
                        }}>
                        
                        <p style={{width: '20px', textAlign: 'right', fontSize: '19px', color: '#1B2A4A'}}>{index+1}.</p>

                        <input
                          type="checkbox"
                          checked={item.IsDone}
                          onChange={() => toggleChecked(item.FirebaseID)}
                          style={{
                            width: 18,
                            height: 18,
                            accentColor: "#1B2A4A",
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        />

                        <textarea
                          type="multiline"
                          minRows='1'
                          maxRows='5'
                          autoFocus='true'
                          value={item.Title}
                          //flex='1'
                          onChange={(e) => updateText(item.FirebaseID, e.target.value)}
                          placeholder="הקלד טקסט..."
                          style={{
                            //flex: 1,
                            width: '100%',
                            height: 'auto',
                            border: "1px solid transparent",
                            background: "#fff",
                            borderRadius: 8,
                            padding: "5px 7px",
                            fontSize: '21px',
                            overflowY: "auto",
                            minHeight: '40',
                            boxSizing: 'border-box',
                            resize: 'none',
                            color: "#1B2A4A",
                            fieldSizing: 'content'    /* The magic line: automatically resizes based on lines of text */
                            // flexShrink: 1,
                            // outline: "none",
                          }}
                          ref={(index===subTasks.length-1) ? targetControlRef : null}
                          onFocus={(e) => (e.target.style.borderColor = "#de4327")}
                          onBlur={(e) => (e.target.style.borderColor = "transparent")}
                        />

                        <button
                          onClick={() => deleteRow(item.FirebaseID)}
                          type='button'
                          style={{
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            color: "#B0473F",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 6,
                            borderRadius: 6,
                            flexShrink: 0,
                            boxShadow: '0px 0px 0px transparent'
                          }}
                          aria-label="מחק שורה"
                          title="מחק שורה"
                        >
                          <Trash2 size={20} />
                        </button>
                    </div>
                  ))}
                </div>

                <button
                        onClick={addRow}
                        type='button'
                        style={{
                          width: "100%",
                          height: '35px',
                          display: "flex",
                          alignItems: "center",
                          alignSelf: "center",
                          justifyContent: "center",
                          gap: 8,
                          color: "#2b2a2a",
                          border: "none",
                          borderRadius: 7,
                          padding: "11px 0",
                          fontSize: '20px',
                          fontWeight: 500,
                          cursor: "pointer",
                        }}
                      >
                        <Plus size={18} />
                        הוסף שורת פעילות
                </button>
              </div>

            </div>

          </div>


          <div className='div_buttons_row'>
            <div>
              <button type='button' style={{backgroundColor: 'red', color: 'white'}} onClick={(e) => handleDelete(e)}>מחיקה</button>
              <label style={{color: '#B4B7BC', fontSize: '16px', paddingTop: '0px', paddingRight: '20px'}}>נערך לאחרונה: {lastUpdate}</label>
            </div>
            <div style={{display: 'flex', gap: '20px'}}>
              <button type='button' className='button_exit' onClick={(e) => onSelectedItem(null)}>יציאה</button>
              <button type='button' className='button_save' onClick={(e) => saveObject(e, saveMode)}>שמירה</button>
            </div>
          </div>
    
    
          {showSubTasksScreen /* || (selectedObject && selectedObject.SubTasks && selectedObject.SubTasks.length > 0) */  &&
                    <SonsPanel  noteObject={selectedObject} onClose={() => setShowSubTasksScreen(false)} onUpdateSubTasks={updateSons}/>
                    // <ShowSubLines  itemObject={selectedItem} subTaskList={subObjectsList} /*onDeleteSubTask={onDeleteSubTask}*//>
          }

          {showLookupScreen &&
                    <Globals.LookupManage title={lookupTitle} tableName={lookupTableName} originalData={lookupData} onClose={(e) => setShowLookupScreen(false)} onSaveLookup={handleSaveLookup} />
          }
        
        </form>
        
    );
}

// ---- Detail panel (the "Sons" form) -----------------------------------
function SonsPanel({ noteObject, onClose, onUpdateSubTasks }) 
{
  const subTasks = noteObject['SubTasks']!==undefined ? noteObject['SubTasks'] : [];



  const addRow = () => {
    const id = newRowId();
    onUpdateSubTasks(noteObject.FirebaseID, [...subTasks, { id: id,  FirebaseID: id, NoteID: noteObject.NoteID, IsDone: false, Title: "" }]);
    handleScrollToControl();
  };

  const deleteRow = (id) => {
    onUpdateSubTasks(noteObject.FirebaseID, subTasks.filter((subTask) => subTask.FirebaseID !==id));
  };

  const toggleChecked = (id) => 
  {
    onUpdateSubTasks(noteObject.FirebaseID, subTasks.map((subTask) => (subTask.FirebaseID === id ? { ...subTask, IsDone: !subTask.IsDone } : subTask)));
  };

  const updateText = (id, value) => 
  {
    onUpdateSubTasks(noteObject.FirebaseID, subTasks.map((subTask) => (subTask.FirebaseID === id ? { ...subTask, Title: value } : subTask)))
  };

  const targetControlRef = useRef(null);
  const handleScrollToControl = () => 
  {
    if (targetControlRef && targetControlRef.current)
    {
      // Smoothly scroll the container to make the target control visible
      targetControlRef.current?.scrollIntoView({
        behavior: 'smooth', 
        flexible: true,
        block: 'nearest', // Aligns element within the scrollable area
      });
      // Scroll manuali
        // Moves the inner scrollbar down by 100 pixels
        //targetControlRef.current.scrollTop = 30;
        //targetControlRef.current.scrollTop = targetControlRef.current.scrollHeight;
      }
  };



  return (

    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 50,
        display: "flex",
        justifyContent: "flex-end",
        fontFamily: "'sans-serif, Segoe UI', -apple-system, BlinkMacSystemFont",
        left: 10
      }}
    >

      {/* overlay */}
      <div
        onClick={onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(20, 28, 46, 0.45)",
        }}/>

      {/* Main Frame */}
      <div
        style={{
          position: "relative",
          width: "min(550px, 92vw)",
          height: "99%",
          background: "#e5e1d8",
          boxShadow: "-12px 0 32px rgba(20,28,46,0.18)",
          display: "flex",
          flexDirection: "column",
          animation: "slideIn 0.22s ease-out",
          direction: 'rtl',
        }}>

        <style>{`
          @keyframes slideIn {
            from { transform: translateX(24px); opacity: 0.6; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}</style>


        {/* header */}
        <div
          style={{
            padding: "20px 20px",
            borderBottom: "1px solid #E4E0D8",
            display: "flex",
            flexDirection: 'column',
            gap: '10px',
            alignItems: "start",
            direction: 'rtl',
            width: '100%',
            //justifyContent: "space-between",
            background: "#1B2A4A",
          }}>
    
          
          <div
            style={{
              display: 'flex', 
              flexDirection: 'row', 
              width: '100%', 
              justifyContent: 'center',
              fontSize: '25px',
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#f8c670",
              fontWeight: 800,
              marginBottom: 4}}>
            פעילות
          </div>

          
          {/* <br/> */}


          <button
              onClick={onClose}
              type='button'
              aria-label="סגור"
              style={{
                background: "rgba(34, 130, 42, 0.94)",
                border: "none",
                borderRadius: 8,
                width: 30,
                height: 30,
                display: "flex",
                flexDirection: 'row',
                alignSelf: 'end',
                cursor: "pointer",
                color: "#FBFAF8",
                paddingBottom: '12px'
              }}>
              X
          </button>

          <div
            style={{
              display: "flex",
              // justifyContent: "start",
              // alignItems: "center",
              marginBottom: 3,
            }}>
              <span style={{fontSize: '20px', color: "#FBFAF8", fontWeight: 600, letterSpacing: "0.03em"}}>
                {subTasks.length} {"פריטים"}
              </span>
          </div>

        </div>


        {/* Main Rows Div */}
        <div style={{flex: 1, overflowY: "auto", padding: "12px 12px" }}>
          
          {/* Sub Headers */}
          {subTasks.length === 0 && (
            <div
              style={{
                textAlign: "center",
                padding: "36px 12px",
                color: "#9CA3AF",
                fontSize: 14,
                border: "1.5px dashed #E4E0D8",
                borderRadius: 8,
              }}
            >
             לחץ על ׳הוסף שורה׳ לפעילות חדשה
            </div>
          )}


          {/* Fields Rows entry */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            
            {subTasks.map((item, index) => 
            (
              <div
                  key={item.FirebaseID}
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: "7px 7px",
                    background: "#F7F5F1",
                    // border: "1px solid #E4E0D8",
                    borderRadius: '7px',
                  }}>
                    
                  
                  <p style={{width: '20px', textAlign: 'right', fontSize: '19px', color: '#1B2A4A'}}>{index+1}.</p>

                  <input
                    type="checkbox"
                    checked={item.IsDone}
                    onChange={() => toggleChecked(item.FirebaseID)}
                    style={{
                      width: 18,
                      height: 18,
                      accentColor: "#1B2A4A",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  />

                  <textarea
                    type="multiline"
                    minRows='1'
                    maxRows='5'
                    autoFocus='true'
                    value={item.Title}
                    //flex='1'
                    onChange={(e) => updateText(item.FirebaseID, e.target.value)}
                    placeholder="הקלד טקסט..."
                    style={{
                      //flex: 1,
                      width: '100%',
                      height: 'auto',
                      border: "1px solid transparent",
                      background: "#fff",
                      borderRadius: '6px',
                      padding: "5px 7px",
                      fontSize: '21px',
                      overflowY: "auto",
                      minHeight: '40',
                      boxSizing: 'border-box',
                      resize: 'none',
                      color: "#1B2A4A",
                      fieldSizing: 'content'    /* The magic line: automatically resizes based on lines of text */
                      // flexShrink: 1,
                      // outline: "none",
                    }}
                    ref={(index===subTasks.length-1) ? targetControlRef : null}
                    onFocus={(e) => (e.target.style.borderColor = "#de4327")}
                    onBlur={(e) => (e.target.style.borderColor = "transparent")}
                  />

                  <button
                    onClick={() => deleteRow(item.FirebaseID)}
                    type='button'
                    style={{
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                      color: "#B0473F",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 6,
                      borderRadius: 6,
                      flexShrink: 0,
                      boxShadow: '0px 0px 0px transparent'
                    }}
                    aria-label="מחק שורה"
                    title="מחק שורה"
                  >
                    <Trash2 size={20} />
                  </button>
              </div>
            ))}

          </div>

        </div>


        {/* footer */}
        <div style={{ padding: "16px 24px", borderTop: "1px solid #E4E0D8" }}>
          <button
            onClick={addRow}
            type='button'
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              background: '#1B2A4A',         /* "#afcbfaf2", */
              color: "#fff",
              border: "none",
              borderRadius: 9,
              padding: "11px 0",
              fontSize: '20px',
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <Plus size={18} />
            הוסף שורה
          </button>
        </div>
      </div>
    </div>
  );
}





function Note()
{
  
  var note =
      {
          NoteID: 0,
          Title: '',
          Description: '',
          LastUpdateDate: '',
          CardBackColor: '',
          ParentNoteID: 0,
          ListTypeID: 1,
          StatusID: 1,
          PriorityID: 1,
          DateDue: '',
          //DateDueToDate: '',
          //TimeDue: '',
          SubTasks: [],
          //ListIndex: 0,
          IsFavorite: 0,
          SubjectLabels: '',
          FirebaseID: '',
          //IsSelect: false,
          CreateUserID: 0,
          //Images: [],
          //CARD_BACKCOLOR_NOTE: '',
          //CARD_BACKCOLOR_CALENDAR_EVENT: ''
      };

      return note;
}

function NoteChild()
{
  var noteChild =
  {
      NoteID: 0,
      Title: '',
      IsDone: false,
      FirebaseID: ''
  };

  return noteChild;
}





// function ShowSubLines({ itemObject, subTaskList /* , onDeleteSubTask */ })
// {
//   const [subObjectsList, setSubObjectsList] = useState(subTaskLiwst);


  
//   if (f_update_mode === 1)
//   {
//     f_update_mode = 2;
//     setSubObjectsList(subTaskList);
//   }

//   function handleDeleteSubLine(lineIndex)
//   {
//       console.log(subObjectsList[lineIndex].Title);
//       const removeItem = 
//               [
//               ...subObjectsList.slice(0, lineIndex),
//               ...subObjectsList.slice(lineIndex + 1)
//               ];
//       //const newArray = subLinesList.filter((e) => i !== subLinesList[lineIndex]);
//       setSubObjectsList(removeItem);

//       //onDeleteSubTask(lineIndex);
//   }


//   return (

//     <div style={{display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px', padding: '10px', overflow: 'auto', maxHeight: '465px', paddingRight: '10px', direction: 'rtl', textAlign: 'right', backgroundColor: '#f9f9f9', border: '1px solid #ccc', borderRadius: '5px'}}>

//       <div style={{/* display: 'flex', flexDirection: 'column', */ gap: '0px', columnGap: '80px', border: '1px solid #ccc', padding: '10px', borderRadius: '5px', bakgroundColor: '#f9f9f9'}}>
//       {
//         subObjectsList.map((item, index) => (
//                 <CreateSubNewline 
//                     key={index}
//                     itemObject={item}
//                     defaultTitle={item.Title} 
//                     defaultIsDone={item.IsDone} 
//                     onDeleteLine={handleDeleteSubLine} 
//                     lineIndex={index} />
//         ))
//       }
//       </div>

//     </div>

//   );
// }

// function CreateSubNewline({defaultTitle, defaultIsDone, onDeleteLine, lineIndex, itemObject})
// {
//   const [title, setTitle] = useState(defaultTitle);
//   const [isDone, setIsDone] = useState(defaultIsDone);


//   if (f_update_mode === 2)
//   {
//     f_update_mode = 3;
//     setTitle(defaultTitle);
//     setIsDone(defaultIsDone);
//   }


//   function handleDeleteSubLine(lineIndex)
//   { 
//     //e.preventDefault();
//     console.log(lineIndex);
//     f_update_mode = 4;
//     onDeleteLine(lineIndex);
//   }
  


//   return (

//     <div style={{display: 'flex', flexDirection: 'row', rowGap: '10px', gap: '50px', padding: '10px', borderRadius: '5px', justifyContent: 'right', border: '1px solid #ccc', backgroundColor: '#f9f9f9'}}>
//       <label  name='lblLineIndex'  style={{fontSize: '20px', color: 'black', marginTop: '2px'}}> {(lineIndex < 9) ? `0${lineIndex+1}` : lineIndex+1} </label>
//       <input  type="checkbox"   checked={isDone} onChange={(e) => setIsDone(e.target.checked)}  style={{height: '25', width: '25px', marginTop: '2px', backgroundColor: 'red', color: 'black'}}/> 
//       <textarea  type="multilines" value={title} maxLength={200}  onChange={(e) => setTitle(e.target.value)} style={{color: 'black', backgroundColor: 'yellow', width: '350px', direction: 'rtl', textAlign: 'right'}}/>
//       <button name='btnDeleteLine' type='button' onClick={(e) => handleDeleteSubLine(lineIndex)} style={{backgroundColor: 'transparent', color: 'black', height: '30px', width: '30px', marginTop: '0px', paddingTop: '25px'}}>
//         X
//       </button>
//     </div>

//   );

// }

/// Not in Use
// function DatabaseChoose({ selectedItem, onSelectedItem })
// {

//   const [windowEl, setWindowEl] = useState(document.getElementById('floatingWindow'));
//   const [overlayEl, setOverlayEl] = useState(document.getElementById('windowOverlay'));

//   function toggleWindow(show) 
//   {
//     if (show) 
//       {
//         windowEl.style.display = 'block';
//         overlayEl.style.display = 'block';
//     } 
//     else 
//       {
//         windowEl.style.display = 'none';
//         overlayEl.style.display = 'none';
//     }
//   }


//   return (

//     <div style={{display: 'none', position: 'fixed', flexDirection: 'column', gap: '10px', marginTop: '10px'}}>
//       <h1>בחר מסד נתונים</h1>
//       <p>Click the button below to see the floating window in action.</p>
      
//       {/* <!-- Trigger Button --> */}
//       <button onclick={toggleWindow(true)}>Open Floating Window</button>

//       {/* <!-- Overlay background component --> */}
//       <div class="overlay" id="windowOverlay" onclick={toggleWindow(false)}></div>

//       {/* <!-- Floating Window Structure --> */}
//       <div class="floating-window" id="floatingWindow">
//           <div class="window-header">
//               <span>Notification</span>
//               <button class="close-btn" onclick={toggleWindow(false)}>&times;</button>
//           </div>

//           <div class="window-content">
//               <p>This is a custom floating window built using clean HTML, CSS, and basic JavaScript.</p>

//               <select value={selectedItem} onChange={(e) => onSelectedItem(Number(e.target.value))}>
//               {
//                 FirebaseHandle.DataBasesConfigList.map((item, index) =>
//                 (
//                   <option value={index} key={index}>{item.projectId} {index+1}</option>
//                 ))  
//               }
//               </select>
//           </div>
//       </div>
    
      
//     </div>

//   );
// }

// function ShowMessageBox2({title, defaultValue, withTextbox}) 
// {
//   const [isOpen, setIsOpen] = useState(false);
//   const [inputValue, setInputValue] = useState(defaultValue);
//   const [answer, setAnswer] = useState(null);
//   const dialogRef = useRef(null);
//   //const isOpen = true;


//   if (f_update_mode)
//   {
//       f_update_mode = false;
//       // Focus the dialog seamlessly when it opens
//       setTimeout(() => dialogRef.current?.showModal(), 0);
//   }

//   // const openPrompt = () => {
//   //     setIsOpen(true);
//   //     // Focus the dialog seamlessly when it opens
//   //     setTimeout(() => dialogRef.current?.showModal(), 0);
//   // };

//   const handleClose = (action) => {
//       setIsOpen(false);
//       dialogRef.current?.close();

//       if (action === 'yes') 
//       {
//          setAnswer('yes');
//       } 
//       else 
//       {
//          setInputValue('no'); 
//       }
//       return action;
//   };

//   return (

//     <div >
//       {/* <button onClick={openPrompt}>Open Prompt</button> */}

//       {isOpen && (
//         <dialog ref={dialogRef} style={{ width: '400px', height: '200px', padding: '20px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
//           <h3>{title}</h3>
          
//           { withTextbox && <input 
//                               type="text" 
//                               value={""} 
//                               style={{backgroundColor: '#aba1ab', color: 'white'}}
//                               onChange={(e) => setInputValue(e.target.value) } 
//                               />
//           }

//           <div style={{ marginTop: '15px', display: 'flex', flexDirection: 'row', gap: '20px' }}>
//             <button style={{height: '30px', fontSize: '16px', paddingTop: '26px'}} onClick={() => handleClose('no')}>ביטול</button>
//             <button style={{height: '30px', fontSize: '16px', paddingTop: '26px'}} onClick={() => handleClose('yes')}>אישור</button>
//           </div>
//         </dialog>
//       )}

//       {/* {answer && <p>You entered: {answer}</p>} */}
//     </div>

//   );
// }



// function ShowInput()
// {
//   const [username, setUsername] = useState('');
//   const [error, setError] = useState('');



//   // const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//   //   const value = e.target.value;
//   //   setUsername(value);

//   //   // Dynamic simple validation
//   //   if (value.length < 3) {
//   //     setError('Username must be at least 3 characters long.');
//   //   } else {
//   //     setError('');
//   //   }
//   // };


//   return (
//     <div style={{ maxWidth: '400px', margin: '50px auto', padding: '20px' }}>
//       <h2>Sign Up Form</h2>
      
//       <InputBox
//         id="username"
//         label="Username"
//         type="text"
//         placeholder="Enter your username"
//         value={username}
//         onChange= {null}      //{handleChange}
//         error={error}
//       />

//       <p>Current State Value: <strong>{username}</strong></p>
//     </div>
//   );
// }
