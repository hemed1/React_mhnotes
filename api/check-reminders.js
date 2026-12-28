
const { initializeApp, cert, getApps, getApp, deleteApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const { getMessaging } = require("firebase-admin/messaging");



module.exports = async function handler(req, res) 
{
  
  //return res.status(401).json({ error: "Unauthorized" });

  try 
  {
    // 1. Verify secret password header
    if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) 
    {
      return res.status(400).json({ error: "Unauthorized" });
    }
    console.log("process.env.CRON_SECRET: " + process.env.CRON_SECRET);

    // Verify environment variable exists
    if (!process.env.FIREBASE_SERVICE_ACCOUNT) 
    {
      return res.status(500).json({ error: "Missing FIREBASE_SERVICE_ACCOUNT environment variable." });
    }


    const rawServiceAccounts = process.env.FIREBASE_SERVICE_ACCOUNT;
    const rawUrls = process.env.FIREBASE_DATABASE_URLS;   // || process.env.FIREBASE_DATABASE_URL || "";

    const databaseUrls = rawUrls.split(";").map((url) => url.trim()).filter(Boolean);
    const databaseUrlsClean = databaseUrls.map((item) => item.split("?")[0].replace(/\/$/, ""));
    //console.log("databaseUrlsClean test: " + databaseUrlsClean[0] + "***" + databaseUrlsClean[1] + "***" + databaseUrlsClean[2]);
    var firebaseConfigs     = databaseUrls.map((item) => item.split("?")[1]);
    firebaseConfigs         = firebaseConfigs.map((item) => JSON.parse(item));
    var serviceAccounts     = rawServiceAccounts.split("?");  
    serviceAccounts         = serviceAccounts.map((item) => JSON.parse(item));
 
    console.log("databaseUrlsClean: " + databaseUrlsClean[0] + "***" + databaseUrlsClean[1] +/*  "***" + databaseUrlsClean[2] */);
    console.log("firebaseConfigs: " + firebaseConfigs[0] + "***" + firebaseConfigs[1]+ '***');
    console.log("serviceAccounts: " + String(serviceAccounts[0]) + '\n' + String(serviceAccounts[1]) /* + '\n' + String(serviceAccounts[2] */));
    //console.log("serviceAccounts: " + String(serviceAccounts[0].project_id) + '\n' + String(serviceAccounts[1].project_id) + '\n' + String(serviceAccounts[2].project_id));
    //console.log("databaseUrlsClean: " + databaseUrlsClean[0] + "\n" + "serviceAccounts: " + serviceAccounts[0] + "\n" + "firebaseConfigs: " + firebaseConfigs[0]);

    //serviceAccounts = serviceAccounts.map((item) => JSON.parse(item));
    //console.log("serviceAccounts fix: " + serviceAccounts[0] + '\n' + serviceAccounts[1] + '\n');

    if (databaseUrls.length === 0) 
    {
      return res.status(500).json({ error: "No database URLs configured." });
    }


     //** Open all Apps */
    console.log('Check all DBs...');
    var apps = [];
    var configs = [];

    for (let i = 0; i < databaseUrls.length; i++) 
    {
      try
      {
        const item = { name: ("db" + ((i+1).toString())), config: firebaseConfigs[i], serviceAccount: serviceAccounts[i], databaseURL: databaseUrlsClean[i] };
        configs.push (item);

        // const serviceAccount = 
        // {
        //   credential: cert(serviceAccounts[i]),
        //   databaseURL: databaseUrlsClean[i],
        // }
        /// Initialize Firebase
        //const app = initializeApp(serviceAccount, ("db"+i.toString()));

 //      const firebaseConfig = firebaseConfigs[i];
 //      const app = initializeApp(firebaseConfig, "db"+i.toString());
 //      console.log('Open DB'+ (i+1).toString() + "   DB Name: " + firebaseConfig.authDomain + " - OK");
 ///     apps.push(app);
      }
      catch (dbError) 
      {
        console.log('Error Open App' + (i+1).toString() + dbError.message);
        return res.status(300).json({ error: "No database URLs configured." });
      }
    }

    //** Safely initialize all named apps in a loop and store their database instances */
    configs.forEach(({ name, databaseURL, serviceAccount }) => 
    {
      if (!getApps().some((app) => app.name === name)) 
      {
        const app = initializeApp(
          {
            credential: cert(serviceAccount),
            databaseURL: databaseURL,
          },
          name
        );
        console.log("Opened db: " + name);
        apps.push(app);
      }
    });

    // Safely initialize all named apps in a loop and store their database instances
    // appConfigs.forEach(({ name, config }) => 
    // {
    //   const alreadyExists = getApps().some((app) => app.name === name);
    //   if (!alreadyExists) 
    //   {
    //     const app = initializeApp(config, name);
    //     apps.push(app);
    //   }
    // });
    // const appsLoop = configs.reduce((acc, item) => 
    // {
    //   const existingApp = getApps().find((a) => a.name === item.name);
    //   const app = existingApp || initializeApp(item.config, item.name);
    //   apps.push(app);
    //   return app;
    //   // Explicitly pass the 'app' instance here
    //   // acc[item.name] = getDatabase(app);
    //   // return acc;
    // }, {});

    console.log('All DBs are opened; ' + apps.length.toString());




    var results = [];
    const now = dateSetFormatLatin(Date.now(), true);
    
    // 5. Loop on All Apps, Url's
    for (let i = 0; i < databaseUrlsClean.length; i++) 
    {
      //const url = databaseUrlsClean[i];
      
      try 
      {
        console.log("Open in loop - Dbs "+ ((i+1).toString() + "   Name: " + configs[i].name) + "   ProjectID: " + configs[i].serviceAccount.project_id);
        
        const app = getApp(configs[i].name);    // Must pass the exact name string used in initializeApp
        const db = getDatabase(app);            // Works cleanly without needing a [DEFAULT] app
        
        const remindersRef = db.ref("TBL_Reminders");

        const snapshot = await remindersRef.orderByChild("scheduledTime").endAt(now).once("value");

        if (!snapshot || !snapshot.exists()) 
        {
          results.push({ db: configs[i].serviceAccount.project_id, sent: 0 });
          continue;
        }

        // const records = Object.keys(snapshot);
        // var dataItems = [];
        // for (let i=0; i<records.length; i++)
        // {
        //     const snapshot = records[i];
        //     const data = snapshot.val(); 
        //     dataItems.push(data);
        // }
        //
        // var dataItems = [];
        // snapshot.forEach( (childSnapshot) => 
        //                               {
        //                                 var record = childSnapshot.val();
        //                                 //const tmp = [...dataItems, record];
        //                                 //dataItems = tmp;
        //                                 dataItems.push( record );
        //                               }
        // );

        const data = snapshot.val();      // dataItems
        //console.log("After search records, find "+ Object.keys(data).length.toString() + "records");
        
        let sentCount = 0;

        for (const id in data) 
        {
            const reminder = data[id];

            //TODO: Just when need Check
            // console.log("--- SENDING DEBUG ---");
            // console.log("Loop Index:", i);
            // console.log("App Name:", app.name);
            // console.log("App Options ProjectId:", app.options.credential.projectId);
            // console.log("Database URL:", configs[i].databaseURL);
            // console.log("Reminder ID:", id);
            //console.log("Token:", reminder.token/* .substring(0, 25) */);

            const objectID = String(reminder.objectID ?? "0");
            const firebaseID = String(reminder.firebaseID ?? "");
            
            // Skip if token is missing
            if (!reminder.token) 
            {
              console.error(`Error: No Token for: ${firebaseConfigs[i].projectId}:`);
              continue;
            }
              
            const message = 
            {
              notification: 
              {
                title: "⏰ תזכורת!",
                body: reminder.text,
              },
              data: 
              {
                title: "⏰ תזכורת!",
                body: reminder.text,
                objectID: objectID,
                firebaseID: firebaseID, 
                url: "?NoteID=" + objectID,
              },
              token: reminder.token,
            };
            
            try
            {
              console.log("Sending message... " + reminder.text, ", objectID: " + objectID, ", firebaseID: " + firebaseID);

              const response = await getMessaging(app).send(message);
              console.log(`Notification sent successfully for ID ${id}:`, response);

              await remindersRef.child(id).remove();
              sentCount++;
            }
            catch (dbError) 
            {
              console.error(`Error sendiing message to: ${configs[i].serviceAccount.project_id}:`, dbError);
              results.push({ db: configs[i].serviceAccount.project_id, error: dbError.message });
            }
        }

        console.log("Finish to send messages, for db: " + firebaseConfigs[i].projectId);
        
        results.push({ db: configs[i].serviceAccount.project_id, sent: sentCount });
      } 
      
      catch (dbError) 
      {
        console.error(`Cron error for ${configs[i].serviceAccount.project_id}:`, dbError);
        results.push({ "db": configs[i].serviceAccount.project_id, error: dbError.message });
      }
    }


    //** Dispose and Close Apps */
    console.log('Disposing and Close Apps...');
    for (let i = 0; i < apps.length; i++) 
    {
      const app = getApp(configs[i].name); // Must pass the exact name string used in initializeApp
      await deleteApp(app)
        .catch((error) => 
        {
          console.log("Error deleting app:", error);
        });
      apps[i] = null;
    }
    console.log('Apps Disposing and Closed OK');

    return res.status(200).json({ checkedAt: now, results });
  } 
  
  catch (error) 
  {
    console.error("Fatal handler error:", error);
    return res.status(500).json({ error: error.message });
  }


  function dateSetFormatLatin(date, isWithTimes = false)
  {
    var result = new Date(date);
    var res = '';

    res = String(result.getFullYear()) + '-' + String(result.getMonth() + 1).padStart(2, '0') + '-' + String(result.getDate()).padStart(2, '0');
    if (isWithTimes)
    {
      res += ' ' + String(result.getHours()).padStart(2, '0') + ':' + String(result.getMinutes()).padStart(2, '0');
    }

    return res;
  }

};















// const { getDatabase } = require("firebase-admin/database");
// const { initializeApp, cert, getApps, getApp, deleteApp } = require("firebase-admin/app");
// const { getMessaging } = require("firebase-admin/messaging");



// module.exports = async function handler(req, res) 
// {
  
//   try 
//   {
//     if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) 
//     {
//       return res.status(401).json({ error: "Unauthorized" });
//     }

//     if (!process.env.FIREBASE_SERVICE_ACCOUNT) 
//     {
//       return res.status(500).json({ error: "Missing FIREBASE_SERVICE_ACCOUNT environment variable." });
//     }

//     //const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
//     //
//     // const app = !getApps().length
//     //   ? initializeApp({ credential: cert(serviceAccount) })
//     //   : getApp();
//     //
//     // const tokenObj = await app.options.credential.getAccessToken();
//     // const accessToken = tokenObj.access_token;

//     const rawUrls = process.env.FIREBASE_DATABASE_URLS || process.env.FIREBASE_DATABASE_URL || "";

//     const databaseUrls = rawUrls.split("@").map((url) => url.trim()).filter(Boolean);
//     console.log("databaseUrls: " + databaseUrls[0] + '\n' + databaseUrls[1]+ '\n');
//     const databaseUrlsClean = databaseUrls.map((item) => item.split("?")[0].replace(/\/$/, ""));
//     console.log("databaseUrlsClean: " + databaseUrlsClean[0] + '\n' + databaseUrlsClean[1]+ '\n');
//     const serviceAccounts   = databaseUrls.map((item) => item.split("?")[1]);
//     console.log("serviceAccounts: " + serviceAccounts[0] + '\n' + serviceAccounts[1]+ '\n');
//     var firebaseConfigs   = databaseUrls.map((item) => item.split("?")[2]);
//     console.log("firebaseConfigs: " + firebaseConfigs[0] + '\n' + firebaseConfigs[1]+ '\n');
//     firebaseConfigs = firebaseConfigs.map((item) => JSON.parse(item));
//     console.log("firebaseConfigs+Json: " + firebaseConfigs[0] + '\n' + firebaseConfigs[1]+ '\n');

//     console.log("databaseUrlsClean: " + databaseUrlsClean[0] + '\n' + "serviceAccounts: " + serviceAccounts[0] + '\n' + "firebaseConfigs: " + firebaseConfigs[0]);


//     if (databaseUrls.length === 0) 
//     {
//       return res.status(500).json({ error: "No database URLs configured." });
//     }

//     //** Open all Apps */
//     console.log('Open all Apps...');
//     var apps = [];
//     for (let i = 0; i < databaseUrls.length; i++) 
//     {
//       try
//       {
//         // const serviceAccount = 
//         // {
//         //   credential: cert(serviceAccounts[i]),
//         //   databaseURL: databaseUrlsClean[i],
//         // }
//         /// Initialize Firebase
//         //const app = initializeApp(serviceAccount);
//         const firebaseConfig = firebaseConfigs[i];
//         const app = initializeApp(firebaseConfig);
//         //app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
//         console.log('Open DB'+ (i+1).toString() + ": OK");
//         apps.push(app);
//         await deleteApp(app)
//           .then(() => 
//           {
//               //console.debug("Firebase app deleted successfully");
//           })
//           .catch((error) => 
//           {
//             console.log("Error deleting app:", error);
//           });

//       }
//       catch (dbError) 
//       {
//         console.log('Error Open App' + (i+1).toString() + dbError.message);
//         return res.status(300).json({ error: "No database URLs configured." });
//       }
//     }
//     console.log('All Apps are opened');




//     const now = Date.now();

//     const results = await Promise.all(
//       databaseUrlsClean.map(async (rawUrl, index) => 
//       {

//         const tokenObj = await apps[index].options.credential.getAccessToken();
//         const accessToken = tokenObj.access_token;
//         // Separate the domain from "?auth=SECRET" cleanly
//         //const [domainPart, queryPart] = rawUrl.split("?");
//         const baseUrl   = rawUrl;       //domainPart.replace(/\/$/, "");
//         const authParam = serviceAccounts[index] ? serviceAccounts[index] : `access_token=${accessToken}`;;         // queryPart ? queryPart : `access_token=${accessToken}`;

//         console.log("baseUrl: " + baseUrl, "authParam: " + authParam);

//         try 
//         {
//           const queryUrl = `${baseUrl}/TBL_Reminders.json?orderBy="scheduledTime"&endAt=${now}&${authParam}`;
//           const response = await fetch(queryUrl);
//           const data = await response.json();

//           if (!response.ok || (data && data.error)) 
//           {
//             return { url: baseUrl, error: data?.error || `HTTP ${response.status}` };
//           }

//           if (!data || Object.keys(data).length === 0) 
//           {
//             return { url: baseUrl, sent: 0 };
//           }

//           let sentCount = 0;

//           for (const id of Object.keys(data)) 
//           {
//             const reminder = data[id];
//             if (!reminder || !reminder.token) continue;

//             await getMessaging(apps[index]).send({
//               notification: {
//                 title: "⏰ תזכורת!",
//                 body: reminder.text,
//               },
//               data: {
//                 title: "⏰ תזכורת!",
//                 body: reminder.text,
//                 url: "/",
//               },
//               token: reminder.token,
//             });

//             await fetch(`${baseUrl}/TBL_Reminders/${id}.json?${authParam}`, {
//               method: "DELETE",
//             });

//             sentCount++;
//           }

//           return { url: baseUrl, sent: sentCount };
//         } catch (err) {
//           return { url: baseUrl, error: err.message };
//         }
//       })
//     );

//     return res.status(200).json({ checkedAt: now, results });

//   } 
//   catch (error) 
//   {
//     console.error("Fatal handler error:", error);
//     return res.status(500).json({ error: error.message });
//   }
// };