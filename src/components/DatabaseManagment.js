import * as FirebaseHandle  from './firebase.js';
import { useState } from 'react';
import '../styles.css';
import * as Globals from '../globals.js';





 export var mainSettingDatabases = FirebaseHandle.mainSettingDatabases;


export function DatabaseManagement()
{
  const [dbID, setDbID] = useState(0);
  const [title, setTitle] = useState('');
  const [dbName, setDbName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [baseUrlForStorage, setBaseUrlForStorage] = useState('');
  const [numeratorNotesID, setNumeratorNotesID] = useState(0);
  const [firebaseID, setFirebaseID] = useState('');
  
  const [configIndex, setConfigIndex] = useState(0);
  const [currentDatabase, setCurrentDatabase] = useState(null);
  const [menuIndexChoose, setMenuIndexChoose] = useState(0);
  const [json, setJson] = useState('');
  const [isGetExamle, setIsGetExamle] = useState(true);
  const [tablesNames, setTablesNames] = useState([]);
  const [currentTableCode, setCurrentTableCode] = useState("");
  const [currentTableName, setCurrentTableName] = useState("");
  const [saveMode, setSaveMode] = useState(1);

  


  //** Set the current DB from list, take his values into inpur fields */
  async function handleChangeDB(dbName, menuIndex)
  {
    var dbIndex = mainSettingDatabases.findIndex((item) => item['DBName']===dbName);
    
    setMenuIndexChoose(menuIndex);
    setSaveMode(2);

    if (dbIndex === -1)
    {
      return;
    }
    
    const db = mainSettingDatabases[dbIndex];

    setDbID(db.ID);
    setTitle(db.Title);
    setDbName(db.DBName);
    setBaseUrl(db.BaseUrl);
    setBaseUrlForStorage(db.BaseUrlForStorage);
    setNumeratorNotesID(db.NumeratorNotesID);
    setFirebaseID(db.FirebaseID);
    
    setCurrentDatabase(db);
    
    dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => item['projectId']===dbName);
    
    if (dbIndex > -1)
    {
      setConfigIndex(dbIndex);
      await getAllDbTablesName(dbName);
    }
  }

  //** Connect to selected DB from list */
  async function handleConnectDB()
  {
    const button = document.getElementById("btnConnect");

    if (button.innerText === "התחבר")
    //if (!currentDatabase || !FirebaseHandle.database || (FirebaseHandle.database && currentDatabase.DBName !== FirebaseHandle.database.app.options.projectId))
    {
      const db = await FirebaseHandle.changeDatabase(configIndex);
      if (!db)
      {
        return;
      }
      button.innerText = "מחובר - נתק";
    }
    else
    {
      FirebaseHandle.dispose();
      button.innerHTML = "התחבר";
    }

  }

  //** Insert User from Json text to Main Setting DB */
  async function handleAddUser()
  {
    const dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => item['projectId']===FirebaseHandle.mainSettingDBname);
   
    if (dbIndex === -1)
    {
      return;
    }
    
    try
    {
      const db = await FirebaseHandle.changeDatabase(dbIndex);
      if (db && isGetExamle)
      {
        const records = await FirebaseHandle.GetTableDataSync("TBL_Users");  
        const jsonRecord = JSON.stringify(records[0]);
        setJson(jsonRecord);
        setIsGetExamle(false);
        return;
      }
      const jsonObject = JSON.parse(json);
      
      const newRecord = await FirebaseHandle.InsertRecord("TBL_Users", jsonObject);
      
      setIsGetExamle(true);
      if (newRecord && newRecord!=="")
      {
        alert("הרשומה נקלטה בהצלחה");
      }
    }
    catch (err) 
    {
      console.error("שגיאה בהפעלת התוכן ", err);
      alert(err);
      return null;
    }

  }

  //** Insert User to DB, from Json text to Main Setting DB */
  async function handleAddUserToDatabase()
  {
    const dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => item['projectId']===FirebaseHandle.mainSettingDBname);
   
    if (dbIndex === -1)
    {
      return;
    }
    
    try
    {
      const db = await FirebaseHandle.changeDatabase(dbIndex);

      if (db && isGetExamle)
      {
        const records = await FirebaseHandle.GetTableDataSync("TBL_UsersToDataBase");  
        const jsonRecord = JSON.stringify(records[0]);
        setJson(jsonRecord);
        setIsGetExamle(false);
        return;
      }
      const jsonObject = JSON.parse(json);
      
      const newRecord = await FirebaseHandle.InsertRecord("TBL_UsersToDataBase", jsonObject);
      
      setIsGetExamle(true);
      if (newRecord && newRecord!=="")
      {
        alert("הרשומה נקלטה בהצלחה");
      }
    }
    catch (err) 
    {
      console.error("שגיאה בהפעלת התוכן ", err);
      alert(err);
      return null;
    }
  }

  //** Insert New Database from Json text to Main Setting DB */
  async function handleAddDatabase()
  {
    const dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => item['projectId']===FirebaseHandle.mainSettingDBname);
   
    if (dbIndex === -1)
    {
      return;
    }
    
    try
    {
      const db = await FirebaseHandle.changeDatabase(dbIndex);

      if (db && isGetExamle)
      {
        const records = await FirebaseHandle.GetTableDataSync("TBL_Databases");  
        const jsonRecord = JSON.stringify(records[0]);
        setJson(jsonRecord);
        setIsGetExamle(false);
        setSaveMode(1);
        return;
      }

      //** Transfer Text with code to Json */
      const jsonObject = JSON.parse(json);
      
      const newRecord = await FirebaseHandle.InsertRecord("TBL_Databases", jsonObject);
      
      setIsGetExamle(true);
      if (newRecord && newRecord!=="")
      {
        alert("הרשומה נקלטה בהצלחה");
      }
    }
    catch (err) 
    {
      console.error("שגיאה בהפעלת התוכן ", err);
      alert(err);
      return null;
    }
  }

  //** Get All Tables names from Selected DB from list */
  async function getAllDbTablesName(DBName) 
  {
    var dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => String(item['projectId']).localeCompare(String(DBName))===0);
    
    if (dbIndex === -1)
    {
      return;
    }
    
    try 
    {
      const db = await FirebaseHandle.changeDatabase(dbIndex);

      const data = await FirebaseHandle.getTablesNameInDB();
      
      if (data) 
      {
        const values = data.map((item, index) => ({label: item, value: index}));
        setTablesNames(values);
      } 
      else 
      {
        setTablesNames([]);
      }
    } 
    catch (error) 
    {
      console.error("Error fetching table names:", error);
    } 
    
  }

  function setTable(value, label)
  {
      setCurrentTableCode(value);
      setCurrentTableName(label);   //tablesNames.filter((item) => item.value === Number(value))[0].value);
  }

  //** Save the values in Input fields into Main Setting DB */
  async function handleSaveDataToMainDB()
  {
    let result;

    const dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => item['projectId']===FirebaseHandle.mainSettingDBname);
   
    if (dbIndex === -1)
    {
      return;
    }
    
    try
    {
      const db = await FirebaseHandle.changeDatabase(dbIndex);

      //** Get Json object from Input fields */
      const values = recoredToJson();

      if (saveMode===1)
      {
        result = await FirebaseHandle.InsertRecord("TBL_Databases", values);
      }
      else
      {
        result = await FirebaseHandle.UpdateRecord("TBL_Databases", firebaseID, values);
      }

      if (result)
      {
        alert("פעולת השמירה הצליחה");
      }
    }
    catch (err) 
    {
      console.error("שגיאה בהפעלת התוכן ", err);
      alert(err);
      return null;
    }
    

    return result;
  }

   //** Save the Json text into Specific DB from list, into Specific table was choosen in Tablesname combo */
  async function handleSaveDataToTable() 
  {
    var result = false;
    var dbIndex = FirebaseHandle.DataBasesConfigList.findIndex((item) => String(item['projectId']).localeCompare(String(currentDatabase.DBName))===0);
    
    if (dbIndex === -1)
    {
      return;
    }
    
    try 
    {
      const db = await FirebaseHandle.changeDatabase(dbIndex);

      //** Transfer Text with code to Json */
      const values = JSON.parse(json);

      if (saveMode===1)
      {
        result = await FirebaseHandle.InsertRecord(currentTableName, values);
      }
      else
      {
        result = await FirebaseHandle.UpdateRecord(currentTableName, firebaseID, values);
      }

      if (result)
      {
        alert("פעולת השמירה הצליחה");
      }
    } 
    catch (error) 
    {
      console.error("Error Save dat to Table:", error);
    } 

    return result;
 
  }

  //** Get Json object from Input fields */
  function recoredToJson()
  {
    return ({FirebaseID: firebaseID, ID: dbID, Title: title, DBName: dbName, BaseUrl: baseUrl, BaseUrlForStorage: baseUrlForStorage, NumeratorNotesID: numeratorNotesID, TypeID: 2});
  }



   
  return (
    
      
      <form style={{display: 'flex', flexDirection: 'column', gap: '7px', width: '100%', height: '100%', paddingTop: '20px', justifyContent: 'space-between', backgroundColor: 'transparent'}}>
        
        <h2 style={{color: '#FFF', textAlign: 'center'}}>ניהול מסדי-נתונים</h2>

        {/* Databases list, db details input */}
        <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '100px', width: '100%', maxHeight: '550px', paddingTop: '20px', paddingRight: '20px', direction: 'rtl'}}>
            
            {/* Databases list */}
            <div className="accordion" style={{width: '500px', height: 'auto', marginRight: '10px', backgroundColor: '#cfcdcd', color: '#000'}}>
              <ul className='list_menu' key="friend-list" style={{gap: '3px'}}>
                      {mainSettingDatabases.map((item, index) => 
                        {
                          return (
                            <li  key={item.ID}  value={item.ID} className="list_menu_item" style={{backgroundColor: (menuIndexChoose === index) ? '#b2b5f2' : '#fff'}} onClick={(e) => handleChangeDB(item.DBName, index)}>
                              <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'right', gap: '7px', width: '100%', height: '100%'}}>
                                  <p  className="title" style={{color: (menuIndexChoose === index) ? 'rgba(101, 34, 139, 0.6)' : "#000", fontWeight: (menuIndexChoose === index) ? '600' : null}}>{item.Title}</p>
                                  <p style={{color: "#434242", fontWeight: '500'}}>{item.DBName}</p>
                              </div>
                            </li>
                          )
                        }
                      )}
              </ul>
            </div>
            
            {/* Input values Frame, Save button */}
            <div style={{display: 'flex', flexDirection: 'column', gap: '10px'}}>
              {/* Input values Frame */}
              <div style={{display: 'flex', flexDirection: 'column', justifyContent: 'right', gap: '10px', direction: 'rtl', width: '600px', maxHeight: '440px', padding: '10px 15px', backgroundColor: 'var(--color-panel_5)', border: '1px solid rgb(233, 235, 238)'}}>
                  <h4 style={{textAlign: 'center', color: '#fff'}}>פרטי מסד-נתונים</h4>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl', paddingTop: '5px'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>מזהה:</label>
                    <input type='number' value={dbID} style={{width: '95%', height: '43px', direction: 'ltr', textAlign: 'left'}}  onChange={(e) => setDbID(e.target.value)}></input>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>כותרת:</label>
                    <input type='text' value={title} style={{width: '95%', height: '43px', direction: 'rtl'}}  onChange={(e) => setTitle(e.target.value)}></input>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>שם:</label>
                    <input type='text' value={dbName} style={{width: '95%', height: '43px', direction: 'ltr', textAlign: 'left'}}  onChange={(e) => setDbName(e.target.value)}></input>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>כתובת:</label>
                    <input type='text' value={baseUrl} style={{width: '95%', height: '43px', direction: 'ltr', textAlign: 'left'}}  onChange={(e) => setBaseUrl(e.target.value)}></input>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>כתובת לאחסון:</label>
                    <input type='text' value={baseUrlForStorage} style={{width: '95%', height: '43px', direction: 'ltr', textAlign: 'left'}}  onChange={(e) => setBaseUrlForStorage(e.target.value)}></input>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>נומרטור:</label>
                    <input type='number' value={numeratorNotesID} style={{width: '95%', height: '43px', direction: 'ltr', textAlign: 'left'}}  onChange={(e) => setNumeratorNotesID(e.target.value)}></input>
                  </div>
                  <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'right', gap: '10px', direction: 'rtl'}}>
                    <label style={{color: 'white', alignSelf: 'center', width: '145px'}}>מזהה רשומה:</label>
                    <input type='text' value={firebaseID} style={{width: '95%', height: '43px', direction: 'ltr', textAlign: 'left'}}  onChange={(e) => setFirebaseID(e.target.value)}></input>
                  </div>
              </div>
              <button type='button' className='button_save' style={{width: '120px', alignSelf: 'end'}} onClick={(e) => handleSaveDataToMainDB()}>שמירה</button>
            </div>

        </div>
          

        {/* Tables combo, selected DB, Json text */}
        <div style={{display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', justifyContent: 'left', paddingRight: '20px', paddingTop: '10px'/* , backgroundColor: 'yellow' */}}>
            {/* Tables combo, selected DB */}
            <div style={{display: 'flex', flexDirection: 'row', gap: '10px'}}>
              <h4 style={{alignSelf: 'center', color: 'yellow', fontWeight: '500'}}><span style={{fontWeight: '500', color: '#fff'}}>שם מסד-נתונים: </span>{currentDatabase?.Title || ''}</h4>
              
              {<Globals.FillCombox  data={tablesNames} defaultValue={currentTableCode} 
                          style={{width: '300px', direction: 'ltr', textAlign: 'left', paddingTop: '30px', fontSize: '19px', color: 'black'}} onChangeFunc={setTable}/>}
                    
              <h4 style={{alignSelf: 'center', color: 'yellow', fontWeight: '500'}}><span style={{fontWeight: '500', color: '#fff'}}>שם טבלה: </span>{currentTableName || ''}</h4>
            </div>

            {/* Json text input */}
            <textarea id='txtJson'  
                      value={json}  
                      style={{fontSize: '21px', fontWeight: '400', width: '1020px', height: '230px', direction: 'ltr', textAlign: 'left', lineHeight: "1.28"}} 
                      onChange={(e) => setJson(e.target.value)}>
            </textarea>
        </div>


        {/* Buttons */}
        <div style={{display: 'flex', flexDirection: 'row', gap: '20px', width: '100%', paddingRight: '20px', paddingTop: '10px', paddingBottom: '40px'}}>
            <button type='button' id="btnConnect" style={{}} onClick={(e) => handleConnectDB()}>התחבר</button>
            <button type='button' style={{}} onClick={(e) => handleAddUser()}>הוסף משתמש</button>
            <button type='button' style={{}} onClick={(e) => handleAddUserToDatabase()}>הוסף משתמש למסד-נתונים</button>
            <button type='button' style={{}} onClick={(e) => handleAddDatabase()}>מסד-נתונים חדש</button>
            <button type='button' style={{}} onClick={(e) => handleSaveDataToTable()}>הפעל טקסט על טבלה</button>
            <button type='button' style={{}} onClick={(e) => setSaveMode(saveMode===1 ? 2 : 1)}>{saveMode===1 ? "הוספה" : "עדכון"}</button>
        </div>
      </form>

    
  )
  
  
}

export function setMainSettingDatabase(value)
{
   mainSettingDatabases = value;
}