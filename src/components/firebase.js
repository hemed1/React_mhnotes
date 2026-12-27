// https://www.google.com/search?q=how+connect+Firebase+to+react.+show+me+example+of+get+data+from+realtime+firebase+table&sca_esv=b2f91a6579888e50&biw=1920&bih=1003&sxsrf=ANbL-n5zO-57By6lumpRXmhbv3u8P53cYA%3A1779628443364&ei=m_kSatn6FYW2hbIP18qmqQo&ved=0ahUKEwiZtMvJgNKUAxUFW0EAHVelKaUQ4dUDCBA&uact=5&oq=how+connect+Firebase+to+react.+show+me+example+of+get+data+from+realtime+firebase+table&gs_lp=Egxnd3Mtd2l6LXNlcnAiV2hvdyBjb25uZWN0IEZpcmViYXNlIHRvIHJlYWN0LiBzaG93IG1lIGV4YW1wbGUgb2YgZ2V0IGRhdGEgZnJvbSByZWFsdGltZSBmaXJlYmFzZSB0YWJsZUjZtANQ3iJY_q4DcAF4AZABAJgBiQGgAZsQqgEENC4xNbgBA8gBAPgBAZgCAqACdMICChAAGEcY1gQYsAPCAgQQIRgKmAMAiAYBkAYIkgcDMS4xoAfdJbIHAzAuMbgHbsIHBTAuMS4xyAcFgAgB&sclient=gws-wiz-serp
// npm install firebase

// src/firebase.js
import { initializeApp, getApps, getApp, deleteApp } from "firebase/app";
import { getDatabase, ref, onValue, update, set, get, push, remove, query, orderByChild, equalTo, startAt, endAt, enableLogging } from "firebase/database";
import { getMessaging, getToken/* , onMessage */ } from "firebase/messaging";
import  * as FirebaseConfig from './dataBasesConfig.js';
import { useEffect, useState } from 'react';
import { dateSetFormatLatin, getFileContent }  from '../globals.js';
import * as Globals from '../globals.js';
import './AuthenticationStyle.css';
//import { exp } from 'firebase/firestore/pipelines';
//import { useSearchParams } from 'react-router-dom';
//import { getAuth } from "firebase/auth";
//import { getFirestore } from "firebase/firestore";
//import { getAnalytics } from "firebase/analytics";
//import { database } from './firebase';
//const analytics = getAnalytics(app);
// export const app = initializeApp(firebaseConfig);
// export const db = getFirestore(app);
// export const auth = getAuth(app);
// export const storage = getStorage(app);

/// https://www.google.com/search?q=react%2C+with+Firebase+realtime+database%2C+why+i+can%27t+call+with+await+%2C+async+function+that+get+data+use+const+%5Bdata%2C+setData%5D+%3D+useState%28%5B%5D%29&sca_esv=114ce2f88324942a&sxsrf=APpeQnsNIwNRKy0AXpbyKw2qHBwFw9bbxA%3A1784032586396&source=hp&ei=Si1Was-tFfjt7_UP1e_GsQw&iflsig=ABILxe8AAAAAalY7WhInafpljqIw120OJKHYwwiauy_L&ved=0ahUKEwjP-s6kl9KVAxX49rsIHdW3McYQ4dUDCCk&uact=5&oq=react%2C+with+Firebase+realtime+database%2C+why+i+can%27t+call+with+await+%2C+async+function+that+get+data+use+const+%5Bdata%2C+setData%5D+%3D+useState%28%5B%5D%29&gs_lp=Egdnd3Mtd2l6IosBcmVhY3QsIHdpdGggRmlyZWJhc2UgcmVhbHRpbWUgZGF0YWJhc2UsIHdoeSBpIGNhbid0IGNhbGwgd2l0aCBhd2FpdCAsIGFzeW5jIGZ1bmN0aW9uIHRoYXQgZ2V0IGRhdGEgdXNlIGNvbnN0IFtkYXRhLCBzZXREYXRhXSA9IHVzZVN0YXRlKFtdKUj8gxBQAFin-A9wCXgAkAEAmAH3AaABsnKqAQYwLjk1Lje4AQPIAQD4AQH4AQKYAkqgAtNPwgILEC4YgAQYsQMYgwHCAhEQLhiABBixAxiDARjHARjRA8ICCBAuGIAEGLEDwgIOEC4YgAQYigUYsQMYgwHCAg4QABiABBiKBRixAxiDAcICFBAuGIAEGIoFGI0GGLEDGMcBGNEDwgIFEC4YgATCAg4QABiABBiKBRiNBhixA8ICCxAAGIAEGLEDGIMBwgILEC4YgAQYxwEY0QPCAgsQABiABBiKBRixA8ICCBAAGIAEGLEDwgIFEAAYgATCAg4QLhiABBixAxjHARjRA8ICChAAGIAEGMkDGArCAgsQABiABBiKBRiSA8ICBxAAGIAEGArCAgwQABiABBgKGAsYsQPCAgkQABiABBgKGAvCAgYQABgWGB7CAggQ
/// ABgWGB4YCsICCxAAGIAEGIoFGIYDwgIFEAAY7wXCAggQABiJBRiiBMICCBAAGIAEGKIEwgIFECEYoAHCAgcQIRgKGKABwgIEECEYFcICBRAhGJ8FwgIEECEYCpgDAJIHBjcuNjEuNqAHh80CsgcGMC42MS42uAfAT8IHCTYuNDcuMjAuMcgHqgGACAE&sclient=gws-wiz


// Turn on network logs to see cross-device synchronization


enableLogging(true); 



var result = null;


export var DataBasesConfigList = FirebaseConfig.dataBasesConfigList;
export var dataBaseIndex = 0;
export const mainSettingDBname= "mhnotes-mainsettingdb"; 
export var mainSettingDatabases = [];
var firebaseConfig = {};
var funcWhenUpdate = null;
var app;
export var database;
var isUpdatingInInsertMode = false;
export var  messaging;
export var G_UserID = 0;
var vapikey = "BJzGRFAsiWNq8x6pGcgfoRbsfi0NZGVbY846c2WRHdUNeIYQw0ivtt1KdCxmD8_4L_rUz5Rm1E_LKBYU60miDgQ";
//const defaultVapiKey = vapikey;


//await Init();


export function getFuncWhenUpdate()
{
    return funcWhenUpdate;
}

export function setFuncWhenUpdate(value)
{
    funcWhenUpdate = value;
}

export async function Init() 
{

  // Get URL parameters like ?=dbIndex = 1
  // const queryParameters = new URLSearchParams(window.location.search)
  // const dbIndex = queryParameters.get("dbIndex")

  // if (dbIndex)
  // {
  //   dataBaseIndex = Number(dbIndex);
  // }
  // else
  // {

    //const tmpDataBaseIndex = await getDatabaseIndexFromFile("launch.json");
    // if (tmpDataBaseIndex)
    // {
    //dataBaseIndex = tmpDataBaseIndex;
    // }

  

  //database = await changeDatabase(dataBaseIndex);


  return ( dataBaseIndex );
}

/// Get DB index from outside Jsson text file - The File Must be in 'Public' folder
/// Fetch the JSON file directly using standard JavaScript fetch
export async function getDatabaseIndexFromFile( fileName ) 
{
  var json = await getFileContent( fileName );
  
  if (json==="")
  {
    return;
  }

  if (json['DatabaselistIndex'] !== null)
  {
    result = Number(json.DatabaselistIndex); 
  }


  return result;
}





/**  Async Firebase's real-time lisener (onValue) */
export function UseListenToDatabase( tableName ) 
{
  const [dataDB, setData] = useState([]);
  //const [loading, setLoading] = useState(true);
  //const [error, setError] = useState(null);

  //var dataDB = [];


  /// Hook 1: Listen to connection state
  useEffect(() => 
  {
    const connectedRef = ref(database, ".info/connected");
    const unsubscribe = onValue(connectedRef, (snap) => 
    {
      var message = '';
      if (snap.val() === true) 
      {
        message = "🟢 Connected to Live Server";
      } 
      else 
      {
        message = "🔴 Disconnected (Using Cache)";
      }
      console.debug(message);
    });

    return () => unsubscribe();
  }, []);


  /// Like Using{} in C#, Clean the function
  useEffect(() => 
  {
    // 1. Create a reference to the specific 'table' (node) in your database
    const dataRef = ref(database, tableName);

    //setLoading(true);

    // Set up the Function var for real-time listener
    const firebaseData = onValue(dataRef, (snapshot) => 
                                          {
                                            if (snapshot.exists()) 
                                            {
                                              if (snapshot.val()) 
                                              {
                                                console.debug("🟢 Get data live from Firebase server!");
                                              } 
                                              else 
                                              {
                                                console.debug("🔴 Error when get data! Listening only to local cache.");
                                              }
                                              const dataItems = [];
                                              let formattedData;
                                              snapshot.forEach( (childSnapshot) => 
                                                                {
                                                                  const record = childSnapshot.val();
                                                                  formattedData = {...record, FirebaseID: childSnapshot.key};      //Object.keys(record).map(key => ({...record, id: key }));
                                                                  if (record['id']!==undefined)
                                                                  {
                                                                    formattedData = {...record, id: childSnapshot.key} 
                                                                  }
                                                                  // if (record['ID']!==undefined)
                                                                  // {
                                                                  //   formattedData = {...record, ID: childSnapshot.key} 
                                                                  // }
                                                                  dataItems.push( formattedData )});
                                              //dataDB = dataItems;
                                              setData(dataItems);
                                              //setLoading(false);
                                              /// will Fired when other device add/update records
                                              const func = getFuncWhenUpdate();
                                              if (func !== null) 
                                              {
                                                func();
                                              }
                                              return (dataItems)
                                            }
                                            else 
                                            {
                                              //dataDB = [];
                                              setData([]);
                                            }
                                            //setLoading(false);
                                            return (dataDB);
                                          },
                                          (err) => 
                                          {
                                            console.error("Firebase read error: ", err);
                                            //dataDB = [];
                                            //setData([]);
                                            //setError(err);
                                            //setLoading(false);
                                            return (dataDB);
                                          }); 

    // Execute the Function var
    return () => firebaseData();

  }, [tableName, dataDB]);


  return (dataDB);
}

// function useGetConnectionState()
// {
  

//   useEffect(() => 
//   {
//     const connectedRef = ref(database, ".info/connected");
//     const unsubscribe = onValue(connectedRef, (snap) => 
//     {
//       var message = '';
//       if (snap.val() === true) 
//       {
//         message = "🟢 Connected to Live Server";
//       } 
//       else 
//       {
//         message = "🔴 Disconnected (Using Cache)";
//       }
//       console.debug(message);
//       return message;
//     });
//     return () => unsubscribe();
//   }, []);


//   //return '';
// }


/// Sync One-Time Fetching - Use get() method.
/// Use async/await call this func
export async function GetTableDataSync( tableName ) 
{
  var data = [];


 
  try 
  {
    await checkDatabase();
    const dataRef = ref(database, tableName);
  
    await get(dataRef)
            .then((snapshot) => 
                  {
                    if (snapshot.exists()) 
                    {
                        const dataItems = [];
                        let formattedData;
                        snapshot.forEach( (childSnapshot) => 
                                          {
                                            const record = childSnapshot.val();
                                            formattedData = {...record, FirebaseID: childSnapshot.key};      //Object.keys(record).map(key => ({...record, id: key }));
                                            if (record['id']!==undefined)
                                            {
                                              formattedData = {...record, id: childSnapshot.key};
                                            }
                                            // if (record['ID']!==undefined)
                                            // {
                                            //   formattedData = {...record, id: record['ID']}      //Object.keys(record).map(key => ({...record, id: key }));
                                            // }
                                            dataItems.push( formattedData )
                                          });
                        data = dataItems;
                        return data;
                        //setData(dataItems);
                    }
                    else 
                    {
                      data = [];
                      //setData([]);
                    }
                    return data;
                  }
                );

  } 
  catch (error) 
  {
    console.error("Error fetching data:", error);
    data = [];
  } 
  // finally 
  // {
  //   setLoading(false);
  // }



  //if (loading) return ( <p>טוען נתונים ...</p> )

  return ( data );
}

/// Firebase's real-time Sync method (onValue)
// Operators Used with orderByChild
// Once you sort a query with orderByChild, you can chain it with range, equality, and limit operators:
// Operator	Purpose	Example
// equalTo(value, key?)	Matches items where the child value equals value.	equalTo('active')
// startAt(value, key?)	Matches items greater than or equal to value (inclusive).	startAt(18)
// startAfter(value, key?)	Matches items strictly greater than value (exclusive).	startAfter(18)
// endAt(value, key?)	Matches items less than or equal to value (inclusive).	endAt(65)
// endBefore(value, key?)	Matches items strictly less than value (exclusive).	endBefore(65)
// limitToFirst(limit)	Returns the first N items from the sorted result.	limitToFirst(10)
// limitToLast(limit)	Returns the last N items from the sorted result.	limitToLast(10)
/// DON'T Use async/await call tyhis func
export function GetQueryAsync(tableName, fieldName, operator, fieldValue1, fieldValue2) 
{
  const [data, setData] = useState([]);
  const [loading/* , setLoading */] = useState(true);


  // Like Using{} in C#, Clean the function
  useEffect(() => 
  {
    checkDatabase();
    const dataRef = ref(database, tableName);
    
    // 2. Build the query (Filtering items where status equals "active")
    var filteredQuery;
    if (operator==="=" && fieldName !== null && fieldValue1 && !fieldValue2)
    {
      if (operator==="=")
      {
        filteredQuery = query(
                          dataRef, 
                          orderByChild(fieldName), 
                          equalTo(fieldValue1));
      }
    }
    else if (operator==="<>" && fieldName !== null && fieldValue1 && fieldValue2)
    {
      filteredQuery = query(
                        dataRef, 
                        orderByChild(fieldName), 
                        startAt(fieldValue1),
                        endAt(fieldValue2));
    }
    else if (operator==="<>" && fieldName !== null && !fieldValue1 && fieldValue2)
    {
      filteredQuery = query(
                        dataRef, 
                        orderByChild(fieldName), 
                        endAt(fieldValue1));
    }
    else if (operator==="<>" && fieldName !== null && fieldValue1 && !fieldValue2)
    {
      filteredQuery = query(
                        dataRef, 
                        orderByChild(fieldName), 
                        startAt(fieldValue1));
    }
    else
    {
      filteredQuery = dataRef;
    }
    

    /// Set up the Function var to Fetch data in real-time
    const firebaseData = onValue(filteredQuery, (snapshot) => 
                                                {
                                                  const dataItems = [];
                                                  let formattedData;
                                                  snapshot.forEach( (childSnapshot) => 
                                                                    {
                                                                      const record = childSnapshot.val();
                                                                      formattedData = {...record, id: record['FirebaseID']};        //Object.keys(record).map(key => ({...record, id: key }));
                                                                      if (record['id']!==undefined)
                                                                      {
                                                                        formattedData = {...record, id: childSnapshot.key};
                                                                      }
                                                                      // if (record['ID']!==undefined)
                                                                      // {
                                                                      //   formattedData = {...record, id: record['ID']}      //Object.keys(record).map(key => ({...record, id: key }));
                                                                      // }
                                                                      dataItems.push( formattedData )
                                                                    });
                                                  setData(dataItems);
                                                  return dataItems;
                                                }
                                  );

    // Execute the Function var
    return () => firebaseData();

  }, [tableName, fieldName, operator, fieldValue1, fieldValue2]);


  if (loading) return <p>Loading...</p>;


  return (data);
}

/// Sync One-Time Fetching - Use get() method.
// Operators Used with orderByChild
// Once you sort a query with orderByChild, you can chain it with range, equality, and limit operators:
// Operator	Purpose	Example
// equalTo(value, key?)	Matches items where the child value equals value.	equalTo('active')
// startAt(value, key?)	Matches items greater than or equal to value (inclusive).	startAt(18)
// startAfter(value, key?)	Matches items strictly greater than value (exclusive).	startAfter(18)
// endAt(value, key?)	Matches items less than or equal to value (inclusive).	endAt(65)
// endBefore(value, key?)	Matches items strictly less than value (exclusive).	endBefore(65)
// limitToFirst(limit)	Returns the first N items from the sorted result.	limitToFirst(10)
// limitToLast(limit)	Returns the last N items from the sorted result.	limitToLast(10)
/// DON'T Use async/await call tyhis func
/// Use async/await call this func
export async function GetQuerySync( tableName, fieldName, operator, fieldValue1, fieldValue2)  
{
  // const [data, setData] = useState([]);
  // const [loading, setLoading] = useState(true);
  var data = [];



  try 
  {
    await checkDatabase();
    const dataRef = ref(database, tableName);
    
    
    // 2. Build the query (Filtering items where status equals "active")
    var filteredQuery;
    if (operator==="=" && fieldName !== null && fieldValue1 && !fieldValue2)
    {
      if (operator==="=")
      {
        filteredQuery = query(
                          dataRef, 
                          orderByChild(fieldName), 
                          equalTo(fieldValue1));
      }
    }
    else if (operator==="<>" && fieldName !== null && fieldValue1 && fieldValue2)
    {
      filteredQuery = query(
                        dataRef, 
                        orderByChild(fieldName), 
                        startAt(fieldValue1),
                        endAt(fieldValue2));
    }
    else if (operator==="<>" && fieldName !== null && !fieldValue1 && fieldValue2)
    {
      filteredQuery = query(
                        dataRef, 
                        orderByChild(fieldName), 
                        endAt(fieldValue1));
    }
    else if (operator==="<>" && fieldName !== null && fieldValue1 && !fieldValue2)
    {
      filteredQuery = query(
                        dataRef, 
                        orderByChild(fieldName), 
                        startAt(fieldValue1));
    }
    else
    {
      filteredQuery = dataRef;
    }


    await get(filteredQuery)
            .then((snapshot) => 
              {
                if (snapshot.exists()) 
                {
                    var dataItems = [];
                    let formattedData;
                    snapshot.forEach( (childSnapshot) => 
                                      {
                                        var record = childSnapshot.val();
                                        formattedData = {...record, id: record['FirebaseID']};        //Object.keys(record).map(key => ({...record, id: key }));
                                        if (record['id']!==undefined)
                                        {
                                          formattedData = {...record, id: childSnapshot.key};
                                        }
                                        // if (record['ID']!==undefined)
                                        // {
                                        //   formattedData = {...record, id: record['ID']}      //Object.keys(record).map(key => ({...record, id: key }));
                                        // }
                                        dataItems.push( formattedData )
                                      });
                    data = dataItems;
                }
                else 
                {
                  data = [];
                }
                return data;
              }
            )
  }
  catch (error) 
  {
    console.error("Error fetching data:", error);
  } 
  


  //if (loading) return ( <p>טוען נתונים ...</p> )


  return ( data );
}

async function checkDatabase()
{
    if (!database)
    {
        await changeDatabase(dataBaseIndex);
    }
}

export async function InsertRecord( tableName, values )
{
  let result = '';
  
  if (values["LastUpdateDate"] !== undefined)
  {
    values.LastUpdateDate =  dateSetFormatLatin(new Date());
  }
  if (values["CreateUserID"] !== undefined)
  {
    values.CreateUserID =  G_UserID;
  }

 
  const tableRef = ref(database, tableName);
  
  await push(tableRef, values)
    .then( (snapshot) => 
          {
            result = snapshot.key;
            values["FirebaseID"] = result;
            if (values["id"] !== undefined)
            {
                values["id"] = result;
            }
          }
    )
    .catch((error) => function() { 
              console.error("Error updating record:", error);
              result = '';
              return '';
            }
    );


    //** Update field 'FirebaseID' after Inser or Update action */
    if (values["FirebaseID"] !== undefined && result !== '')
    {
      await updateFirebaseIDAfterUpdate(tableName, values, result);
    }

    

    return result;
}

//** Update field 'FirebaseID' after Inser or Update action */
async function updateFirebaseIDAfterUpdate(tableName, values, firebaseID)
{
  const funcWhenUpdate = getFuncWhenUpdate();
  setFuncWhenUpdate(null);
  setIsUpdatingInInsertMode(true);

  var json =  {FirebaseID: firebaseID};
  if (values["id"] !== undefined)
  {
    json["id"] = firebaseID;
  }
  await UpdateField(tableName, firebaseID, json);
  setIsUpdatingInInsertMode(false);
  setFuncWhenUpdate(funcWhenUpdate);

}


export function getIsUpdatingInInsertMode()
{
  return isUpdatingInInsertMode;
}

export function setIsUpdatingInInsertMode( value )
{
  isUpdatingInInsertMode = value;
}

/// Set ALL fields in record
/// param 'recordKey' - The uniqee key to focus specific record
export async function UpdateRecord( tableName, recordKey, values )
{
    if (String(recordKey).trim() === "")
    {
      alert("מזהה הרשומה ריק");
      return false;
    }

    if (values["LastUpdateDate"] !== undefined)
    {
      values.LastUpdateDate =  dateSetFormatLatin(new Date());
    }
    if (values["CreateUserID"] !== undefined)
    {
      values.CreateUserID =  G_UserID;
    }

    var key = '';
    const tableRef = ref(database, `${tableName}/${recordKey}`);

    await set(tableRef, values)
        .then(() => 
              {
                key = tableRef.key;
                values["FirebaseID"] = key;
                if (values["id"] !== undefined)
                {
                    values["id"] = key;
                }
                //console.debug("Record updated successfull !");
                result = true;
                return true;
              }
        )
        .catch((error) => function() { 
                console.error("Error updating record:", error);
                result = false;
                return false;
              }
        );
      

    //** Update field 'FirebaseID' after Inser or Update action */
    if (values["FirebaseID"] !== undefined && key !== '')
    {
      await updateFirebaseIDAfterUpdate(tableName, values, key);
    }

  
    return result;
}

/// Update Specific fields to save (not All)
/// Asume that the record have field 'FirebasID' to find the record
export async function UpdateField(tableName, recordKey, values) 
{
  var result = false;

  if (String(recordKey).trim() === "")
  {
    alert("מזהה הרשומה ריק");
    return false;
  }

  if (values["LastUpdateDate"] !== undefined)
  {
    values.LastUpdateDate =  dateSetFormatLatin(new Date());
  }
  if (values["CreateUserID"] !== undefined)
  {
    values.CreateUserID =  G_UserID;
  }

  // 1. Create a reference to the specific 'table' (node) in your database
  var tableRefUrl = tableName + "/" + recordKey;
  
  const tableRef = ref(database, tableRefUrl);
  //const tableRef = ref(database, `${tableName}/${recordKey}`);

  await update(tableRef, values)
          .then(() => 
          {
            //console.debug("Field updated successfully!");
            result = true;
          })
          .catch(
            (error) => console.error("Error updating Field:", error)
          );

  // };


  // const UserProfile = ({ recordKey }) => {
  //   const [recordData, setUserData] = useState(null);

  //   useEffect(() => {
  //     const userRef = ref(database, `${tableName}/${recordKey}`);

  //     // Subscribe to changes
  //     const unsubscribe = onValue(userRef, (snapshot) => {
  //                           const data = snapshot.val();
  //                           setUserData(data);
  //                         });

  //     // Cleanup subscription on unmount
  //     return () => unsubscribe();
  //   }, [recordKey]);

  //   if (!recordData) 
  //     return <p>Loading...</p>;

  //   return <div>{recordData.name}'s Profile</div>;
  // };
  
  return result;
}

export async function DeleteRecord( tableName, recordKey)
{
  if (String(recordKey).trim() === "")
  {
    alert("מזהה הרשומה ריק");
    return false;
  }

  setIsUpdatingInInsertMode(true);

  const tableRef = ref(database, `${tableName}/${recordKey}`);

  await remove(tableRef)
      .then(() => 
            {
              //setRecordData(data);
              //console.debug("Record deleted successfull !");
              result = true;
              return true;
            }
      )
      .catch((error) => function() { 
              console.error("Error updating record:", error);
              result = false;
              return false;
            }
      );

  setIsUpdatingInInsertMode(false);

  return result;
}

export async function DeleteAllRecords( tableName )
{

  const getTable = await GetTableDataSync(tableName);

  if (!getTable)
  {
    //alert("לא הצלחנו למצוא את הרשומה הרצוייה");
    return false;
  }

  const tableRef = ref(database, tableName);

  await remove(tableRef)
      .then( snapshot => 
            {
              //setRecordData(data);
              console.debug("All Records deleted successfull !");
              return true;
            }
      )
      .catch((error) => function() { 
              console.error("Error updating record:", error);
              return false;
            }
      );


  return false;
}

export async function dispose()
{

  if (getApps().length === 0)
  {
    return;
  }

  const appCurrent = getApp(); // Gets the default app
  
  if (!appCurrent)
  {
    return;
  }

  await deleteApp(appCurrent)
          .then(() => 
          {
              //console.debug("Firebase app deleted successfully");
          })
          .catch((error) => 
          {
            console.log("Error deleting app:", error);
          });

  app = null;
  database = null;

}

export function isDatabaseOpen()
{
    return (getApps().length > 0 && database)
}

/// Change Databse
export async function changeDatabase(dbIndex)
{
  try
  {
    await dispose();

    firebaseConfig = DataBasesConfigList[dbIndex];
    vapikey = firebaseConfig.vapiKey;   // || defaultVapiKey;
    // var { email, ...objectWithoutEmail } = firebaseConfig;
    // firebaseConfig = objectWithoutEmail;

    //** Initialize Firebase */
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    //app.automaticDataCollectionEnabled = true;
    
    database = getDatabase(app);
    
    //** Initialize Firebase Cloud Messaging */
    messaging = getMessaging(app);
  }
  catch (err) 
  {
    console.error("An error occurred while connecting db ", err);
    return null;
  }

  
  return database;
}

// Request user permission and get FCM token
export const requestForToken = async () => 
{
  try 
  {
    // 1. Request notification permission
    const permission = await Notification.requestPermission();

    if (permission !== "granted") 
    {
      console.log("Notification permission denied by user.");
      return null;
    }
    // // 1. Force the permission check to be a reliable Promise
    // const permission = await new Promise((resolve) => 
    // {
    //   const result = Notification.requestPermission(resolve);
    //   if (result && typeof result.then === 'function') 
    //   {
    //     result.then(resolve);
    //   }
    // });


    // 2. Now it will strictly wait here until the user clicks Allow/Block
    if (permission === "granted") 
    {

      // 2. Build the Service Worker URL with the active project's config parameters
      //const { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId } = app.options;
      // const swUrl = `/firebase-messaging-sw.js?apiKey=${encodeURIComponent(apiKey)}&
      //                                          authDomain=${encodeURIComponent(authDomain)}&
      //                                          projectId=${encodeURIComponent(projectId)}&
      //                                          storageBucket=${encodeURIComponent(storageBucket)}&
      //                                          messagingSenderId=${encodeURIComponent(messagingSenderId)}&
      //                                          appId=${encodeURIComponent(appId)}
      //                                          vapiKey=${encodeURIComponent(vapikey)}`;

      // 1. Register the Service Worker and wait until it is active
      const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js");   // swUrl
      await navigator.serviceWorker.ready;
      
      

      // // 3. Check if an old PushSubscription exists with a mismatched VAPID key
      // const existingSub = await registration.pushManager.getSubscription();
      // if (existingSub && existingSub.options?.applicationServerKey) 
      // {
      //   // Unsubscribe if you recently rotated VAPID keys or switched projects
      //   // (Optional: keep this active during testing so you always get a clean subscription)
      //   await existingSub.unsubscribe();
      // }


      // Initialize Firebase Cloud Messaging
      messaging = getMessaging(app);
      
      // 2. Get the FCM token bound to that Service Worker and your project's VAPID key
      const currentToken = await getToken(messaging, 
        {
          vapidKey: vapikey,
          serviceWorkerRegistration: registration
        });
      

      if (currentToken) 
      {
        console.log("FCM Token secured:", currentToken);
        return currentToken;
      } 
      else 
      {
        console.log("No registration token available.");
      }
    } 
    else
    {
      console.log("Notification permission denied by user.");
    }
  } 
  catch (err) 
  {
    console.error("An error occurred while retrieving token: ", err);
  }
};



  // FileInputStream serviceAccount =
  // new FileInputStream("path/to/serviceAccountKey.json");

  // FirebaseOptions options = new FirebaseOptions.Builder()
  // .setCredentials(GoogleCredentials.fromStream(serviceAccount))
  // .setDatabaseUrl("https://meirhemed-mhnotes-default-rtdb.firebaseio.com")
  // .build();

  // FirebaseApp.initializeApp(options);




// // NOT in Use - Listen for foreground messages
// export const onMessageListener = () =>
//   new Promise((resolve) => 
//   {
//     onMessage(messaging, (payload) => 
//     {
//       resolve(payload);
//     });
//   });


//** Save/Send scheduled Reminder notification*/
// export const saveScheduleReminder = async (e, targetDate) => 
// {
//     e.preventDefault();

//     if (!token || !reminderText || !scheduleDateTime) 
//     {
//       alert("Please grant notification permission and fill in all fields.");
//       return;
//     }

//     // Convert selected date/time to a UNIX timestamp (milliseconds)
//     const targetTimestamp = targetDate;
//     //const targetTimestamp = new Date(scheduleDateTime).getTime();

//     try 
//     {
//       const remindersRef = ref(database, "reminders");
//       const newReminderRef = push(remindersRef);
      
//       await set(newReminderRef, 
//       {
//         token: token,
//         text: reminderText,
//         scheduledTime: targetTimestamp
//       });

//       notifierRef.current.success("Reminder scheduled successfully!");
//       setReminderText("");
//       setScheduleDateTime("");
//     } 
//     catch (error) 
//     {
//       console.error("Error saving to database:", error);
//     }
// };
  
//** Make ID numbers with minimum 'holes'*/
export async function changeIDs(mainTableName)
{
  
  const data   = [...await GetTableDataSync(mainTableName)].sort((a, b) => a.NoteID - b.NoteID);
  const childs = [...await GetTableDataSync('TBL_NotesChilds')].sort((a, b) => a.NoteID - b.NoteID);
  const images = [...await GetTableDataSync('TBL_NotesImages')].sort((a, b) => a.NoteID - b.NoteID);

  var index = 0
  var id = data[0].NoteID

  while (index < data.length)
  {
      index++;
      if (index >= data.length)
      {
        break;
      }

      const compareNoteID = data[index].NoteID;
      if (compareNoteID !== id+1)
      {
          id++;
          const newNoteID = id;
          var subChilds = [...childs].filter((item) => item.NoteID === compareNoteID);
          subChilds.map( async (item)  => 
          {
              await UpdateField('TBL_NotesChilds', item.FirebaseID, {NoteID: newNoteID})
          })

          var newImages = [...images].filter((item) => item.NoteID === compareNoteID);
          newImages.map( async (item)  => 
          {
              await UpdateField('TBL_NotesImages', item.FirebaseID, {NoteID: newNoteID})
          })
          
          await UpdateField(mainTableName, data[index].FirebaseID, {NoteID: newNoteID});
          //data[index].NoteID = noteID+1;
          //index++;
      }
      else
      {
          id++;
      }
  }

  alert("Done!");

}

export async function getTablesNameInDB() 
{
  var tablesName = [];
  
  const rootRef = ref(database);
  const snapshot = await get(rootRef);

  if (snapshot.exists()) 
  {
    const data = snapshot.val();
    // 3. Extract only the top-level keys ("table names")
    tablesName = Object.keys(data);
  }

  return tablesName;
}

/**
 * 1. Get get email from user.
 *    If fields of Email & Password are empty - Reset (write the values user enter) fields in Users table.
 * 2. Search in Users table if there is User with this email & Password.
 *    if did not find, give alert and get out.
 * 3. Search with the email in database configurations array..
 *    if did not find, give alert and get out.
 * 4. if user haz more than 1 database, there will be a default database ID in settings tabl.
 * 5. Compare the email and the password to Fields in Aettings table.
 */
export function AuthenticationScreen({onConfirm, onExit})
{
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [firstEmail, setfirstEmail] = useState('');
    const [isShowWaitMessage, setIsShowWaitMessage] = useState(false);



    function handleExit()
    {
      if (onExit!==undefined)
      {
        onExit();
      }
    }

    async function handleConfirm(e)
    {

      if (e !== 13)
      {
        return;
      }
      if (email==="" || password==="")
      {
        alert('חובה להקליד מייל וסיסמה');
        return;
      }

      // if (email==="hemedmeir@gmail.com")
      // {
      //   setEmail("");
      //   setPassword("");
      //   return;
      // }

      setIsShowWaitMessage(true);

      /** Search the config object of Main Settings db */
      var dbIndex = DataBasesConfigList.findIndex((item) => item['projectId']===mainSettingDBname);
      if (dbIndex===-1)
      {
        setIsShowWaitMessage(false);
        alert('המערכת לא מצאה את המידע כדי להתחבר למסד-הנתונים הראשי');
        if (onConfirm!==undefined)
        {
          onConfirm(-1);
        }
        return -1;
      }

      /** Connect to Main Setting db */
      database = await changeDatabase(dbIndex);

      /** When email & password empty - Update new values in User table */
      if (email==='' && password==='')
      {
        const dataUsers = await GetQuerySync('TBL_Users', 'Email', '=', firstEmail);
        if (dataUsers)
          {
          var values = {Email: email, Password: password};
          await UpdateField('TBL_Users', dataUsers['FirebaseID'], values);

          const dataSettings = await GetTableDataSync('TBL_Serttins');
          if (dataSettings && dataSettings.length>0)
          {
            values = {UserEmail: email, UserPassword: password};
            await UpdateField('TBL_Serttins', dataSettings[0].FirebaseID, values);
            setfirstEmail(email);
          }
          
          if (onConfirm!==undefined)
          {
            onConfirm(-1);
          }
          return -1;
        }
      }
      
      /** Check validity of the email */
      var dataCheck = await GetQuerySync('TBL_Users', 'Email', '=', email);
      if (!dataCheck || dataCheck.length===0)
      {
        setIsShowWaitMessage(false);
        alert('משתמש עם מייל כזה, לא מוכר במערכת');
        if (onConfirm!==undefined)
        {
          onConfirm(-1);
        }
        return -1;
      }

      mainSettingDatabases = await GetTableDataSync('TBL_Databases');
      
      G_UserID = dataCheck[0].UserID;

      dbIndex = DataBasesConfigList.findIndex((item) => item['email']!==undefined && item['email'] === email)
      if (dbIndex===-1)
      {
        setIsShowWaitMessage(false);
        alert('המערכת לא מצאה את כתובת המייל כדי להתחבר למסד-הנתונים שלך');
        if (onConfirm!==undefined)
        {
          onConfirm(-1);
        }
        return -1;
      }


      // const json = {DefaultDatabaseID: 5, FirebaseID: '', MainDataName: 'mhnotes-mainsetting', MainDatabaseUrl: 'mhnotes-mainsettingdb-default-rtdb.firebaseio.com', UserEmail: 'hemedmeir@gmail.com', UserPassword: 'tom'};
      // const res = await InsertRecord('TBL_Settings', json);
      
      /** Connect to customer db */
      database = await changeDatabase(dbIndex);

      dataCheck = await GetTableDataSync('TBL_Settings');
      
      /** Check validity of the password */
      if (dataCheck && dataCheck.length>0 && String(dataCheck[0]['UserPassword']) !== password)
      {
          setIsShowWaitMessage(false);
          alert('סיסמה לא נכונה');
          if (onConfirm!==undefined)
          {
            onConfirm(-1);
          }
          return -1;
      }

      
      dataBaseIndex = dbIndex;
      
      if (onConfirm!==undefined)
      {
        onConfirm(dbIndex, mainSettingDatabases);
      }


      return dbIndex;;
    }

    return (

      <div style={{position: 'absolute', top: '100px', height: 'auto', display: 'flex', flexDirection: 'column', gap: '50px', alignSelf: 'center'}}>


        <div className='AuthenticationStyle' style={{border: '1px solid "#ece6e6"', backgroundColor: '#343a40'}}>

          <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
            <Globals.FieldInScreen  captionText="הקלד כתובת מייל"  fieldID="txtEmail" textAlign='right' direction='rtl'
              control={
                <input  id='txtEmail' type='text' autoFocus='true' value={email} placeholder='הקלד כתובת מייל'  style={{fontFamily: 'Tahoma', fontSize: '20px', fontWeight: '400', textAlign: 'left', direction: 'ltr'}}   onChange={(e) => setEmail(e.target.value)} />
              }
              />
              
            <Globals.FieldInScreen  captionText="הקלד סיסמה"  fieldID="txtPassword"  textAlign='right' direction='rtl'
                control={
                  <input  id='txtPassword' type='password' value={password} placeholder='הקלד סיסמה'  style={{fontFamily: 'Tahoma', fontSize: '20px', fontWeight: '400', textAlign: 'left', direction: 'ltr'}}   
                  onChange={(e) => setPassword(e.target.value)} 
                  onKeyUp={(e) => handleConfirm((e.keyCode===13 ? 13 : e))}/>
                }
                />
          </div>

          <div style={{display: 'flex', flexDirection: 'row', justifyContent: 'space-evenly'}}>
            <button type='button' className='button_save' onClick={(e) => handleConfirm(13)}>אישור</button>
            <button type='button' style={{backgroundColor: 'red', color: 'white'}} onClick={(e) => handleExit()}>יציאה</button>
          </div>

        </div>


        {isShowWaitMessage && Globals.showMessage('אנא המתן ...')}
      
      </div>
    );
}

