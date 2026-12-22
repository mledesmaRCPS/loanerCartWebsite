require('dotnev').config();
const googleapis = require('googleapis');
const {JWT} = require('google-auth-library');
const fs = require('fs');
const express = require('express');
const service = express();
const mysql = require('mysql');
const { request } = require('https');
const credentials = JSON.parse(fs.readFileSync('credentials.json', 'utf8'));
const connection = mysql.createConnection(credentials);
const google = googleapis.google || googleapis;
const auth = new JWT({
  email: process.env.GOOGLE_CLIENT_EMAIL,
  key: process.env.GOOGLE_PRIVATE_KEY ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n') : undefined,
  scopes: ['https://www.googleapis.com/auth/admin.directory.device.chromeos'],
  subject: 'block.loaners@rcps.net',
});
const admin = google.admin({version: 'directory_v1', auth});

console.log('Has email:', Boolean(process.env.GOOGLE_CLIENT_EMAIL), 'Has key:', Boolean(process.env.GOOGLE_PRIVATE_KEY));

connection.connect(error => {
  if (error) {
    console.error(error);
    process.exit(1);
  }
});

service.use((request, response, next) => {
    response.set('Access-Control-Allow-Origin', '*');
    next();
});
service.options('/{*splat}', (request, response) => {
    response.set('Access-Control-Allow-Headers', 'Content-Type');
    response.set('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE');
    response.sendStatus(200);
});
//THIS SHOULD BE FOR GETTING ALL BLOCK LOANERS AND WHO CHECKED THEM OUT LAST

//RECIEVE ALL INSERTS HERE
function rowOfStudent(row) {
    return {
        id: row.id,
        email: row.email,
        first_name: row.first_name,
        last_name: row.last_name,
        username: row.username,
    }
}
function rowOfBL(row) {
  return {
    loanerNumber: row.loanerNumber,
    id: row.id,
    serialNumber: row.serialNumber,
    blStatus: row.blStatus,
  }
}
function rowOfResponses(row) {
  return {
    checkedTime: row.checkedTime,
    blStatus: row.blStatus,
    email: row.email,
    reason: row.reason,
    blockLoaner: row.blockLoaner,
  }
}

function rowOfLoanerStatuses(row) {
  return {
    checkedTime: row.checkedTime,
    reason: row.reason,
    email: row.email,
    first_name: row.first_name,
    last_name: row.last_name,
    id: row.id,
  }
}

function rowOfConfirmedStudent(row) {
  return {
    username: row.username,
  }
}
function rowOfEmail(row) {
  return {email: row.email,}
}
function rowOfBlStatus(row) {
  return {blStatus: row.blStatus,}
}
function rowOfFreqFly(row) {
  return {
    outs: row.outs,
    first_name: row.first_name,
    last_name: row.last_name,
  }
}
function rowOfDoughnut(row) {
  return {
    reason: row.reason,
    frequency: row.frequency,
  }
}
function rowOfLineChart(row) {
  return {
    month: row.month,
    checkouts: row.checkouts,
  }
}

service.use(express.json());
/*
THERE ARE ONLY GET REQUESTS FROM HERE ON OUT
*/
// GET ALL BLOCK LOANERS
service.get('/block-loaners', (request, response) => {
  const query = "SELECT * FROM BlockLoaners;";
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfBL)
      })
    }
  });
});
// GET INFO OF SPECIFIC BLOCK LOANER
service.get('/block-loaner/:blockLoaner', (request, response) => {
  const query = "SELECT * FROM BlockLoaners WHERE loanerNumber = ?;";
  params = [request.params.blockLoaner];

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfBL)
      })
    }
  });
});

// GET STATUS OF SPECIFIC BLOCK LOANER
service.get('/block-loaners/:blockLoaner', (request, response) => {
  const query = "SELECT blStatus FROM BlockLoaners WHERE loanerNumber = ?;";
  params = [request.params.blockLoaner];

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfBlStatus)
      })
    }
  });
});

// GET ALL BLOCK LOANERS THAT ARE IN
service.get('/block-loaners-in', (request, response) => {
  const query = "SELECT * FROM BlockLoaners WHERE blStatus = 1";
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: rows.map(rowOfBL),
      });
    }
  });
})

// GET ALL BLOCK LOANERS THAT ARE OUT
service.get('/block-loaners-out', (request, response) => {
  const query = "SELECT * FROM BlockLoaners WHERE blStatus = 0";
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: rows.map(rowOfBL),
      });
    }
  });
});

// GET ALL STUDENTS
service.get('/students', (request, response) => {
  const query = "SELECT * FROM Students;";
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfStudent)
      })
    }
  });
});
// GET STUDENT BY USERNAME
service.get('/students/:username', (request, response) => {
  const query = "SELECT username FROM Students WHERE username = ? LIMIT 1;";
  params = [request.params.username];

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfConfirmedStudent)
      })
    }
  });
});

//GET STUDENT WHERE ID IS LIKE
service.get('/studentsID/:id', (request, response) => {
  const query = "SELECT * FROM Students WHERE id LIKE CONCAT(?,'%');";
  params = [request.params.id];

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfStudent)
      })
    }
  });
});

//GET STUDENT WHERE FIRST NAME IS LIKE
service.get('/studentsFirstName/:first_name', (request, response) => {
  const query = "SELECT * FROM Students WHERE first_name LIKE CONCAT('%',?,'%');";
  params = [request.params.first_name]

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfStudent)
      })
    }
  });
});

//GET STUDENT WHERE LAST NAME IS LIKE
service.get('/studentsLastName/:last_name', (request, response) => {
  const query = "SELECT * FROM Students WHERE last_name LIKE CONCAT('%',?,'%');";
  params = [request.params.last_name]

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfStudent)
      })
    }
  });
});

//GET STUDENT WHERE EMAIL IS LIKE
service.get('/studentsEmail/:email', (request, response) => {
  const query = "SELECT * FROM Students WHERE email LIKE CONCAT(?,'%');";
  params = [request.params.email];

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfStudent)
      })
    }
  });
});

// GET ALL FORM RESPONSES
service.get('/form-responses', (request, response) => {
  const query = "SELECT * FROM FormResponses;";
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfResponses)
      })
    }
  });
});

service.get('/form-responses/:blockLoaner', (request, response) => {
  const query = "SELECT email FROM FormResponses WHERE blockLoaner = ? ORDER BY checkedTime DESC LIMIT 1;";
  params =[request.params.blockLoaner]

  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: rows.map(rowOfEmail)
      });
    }
  });
});

// GET LAST CHECKOUT OF A CERTAIN BLOCK LOANER
service.get('/lastBlockLoanerOut/:blockLoaner', (request, response) => {
  const query = "SELECT fr.checkedTime, fr.reason, fr.email, st.first_name, st.last_name, st.id FROM FormResponses fr INNER JOIN Students st ON fr.email = st.email WHERE fr.blStatus = 0 AND fr.blockLoaner = ? ORDER BY fr.checkedTime DESC LIMIT 1;"
  params = [request.params.blockLoaner];
  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfLoanerStatuses)
      })
    }
  });
});
// GET LAST CHECK IN OF A CERTAIN BLOCK LOANER
service.get('/lastBlockLoanerIn/:blockLoaner', (request, response) => {
  const query = "SELECT fr.checkedTime, fr.reason, fr.email, st.first_name, st.last_name, st.id FROM FormResponses fr INNER JOIN Students st ON fr.email = st.email WHERE fr.blStatus = 1 AND fr.blockLoaner = ? ORDER BY fr.checkedTime DESC LIMIT 1;"
  params = [request.params.blockLoaner];
  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfLoanerStatuses)
      })
    }
  });
});

// GET LAST 5 CHECKOUTS OF A CERTAIN BLOCK LOANER ALONG WITH WHO IT WAS
service.get('/blockLoanerOuts/:blockLoaner', (request, response) => {
  const query = "SELECT fr.checkedTime, fr.reason, fr.email, st.first_name, st.last_name, st.id FROM FormResponses fr INNER JOIN Students st ON fr.email = st.email WHERE fr.blStatus = 0 AND fr.blockLoaner = ? ORDER BY fr.checkedTime DESC LIMIT 5;"
  params = [request.params.blockLoaner];
  connection.query(query, params,(error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfLoanerStatuses)
      })
    }
  });
});

// GET LAST 5 CHECKINS OF A CERTAIN BLOCK LOANER ALONG WITH WHO IT WAS
service.get('/blockLoanerIns/:blockLoaner', (request, response) => {
  const query = "SELECT fr.checkedTime, fr.reason, fr.email, st.first_name, st.last_name, st.id FROM FormResponses fr INNER JOIN Students st ON fr.email = st.email WHERE fr.blStatus = 1 AND fr.blockLoaner = ? ORDER BY fr.checkedTime DESC LIMIT 5;"
  params = [request.params.blockLoaner];
  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfLoanerStatuses)
      })
    }
  });
});

// GET LAST 10 ACTIVITIES OF A CERTAIN BLOCK LOANER ALONG WITH WHO IT WAS
service.get('/blockLoanerActivities/:blockLoaner', (request, response) => {
  const query = "SELECT fr.checkedTime, fr.reason, fr.email, st.first_name, st.last_name, st.id FROM FormResponses fr INNER JOIN Students st ON fr.email = st.email WHERE fr.blockLoaner = ? ORDER BY fr.checkedTime DESC LIMIT 10;"
  params = [request.params.blockLoaner];
  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok:true,
        results: rows.map(rowOfLoanerStatuses)
      })
    }
  });
});

service.get('/frequentFlyers/:days', (request, response) => {
  const query = "SELECT COUNT(*) AS outs, st.first_name, st.last_name FROM FormResponses fr INNER JOIN Students st ON fr.email = st.email WHERE fr.blStatus = 0 AND fr.checkedTime >= CURRENT_TIMESTAMP - INTERVAL ? DAY GROUP BY fr.email, st.first_name, st.last_name HAVING Count(*) >4;"
  params = [request.params.days];
  connection.query(query, params, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: rows.map(rowOfFreqFly)
      })
    }
  });
});

//GET STATS FOR DOUGHNUT CHART
service.get('/doughnut', (request, response) => {
  const query = "SELECT reason, COUNT(*) as frequency FROM FormResponses WHERE reason <> 'Return' AND reason <> 'Admin Return' GROUP BY reason;";
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      })
    }
    else {
      response.json({
        ok: true,
        results: rows.map(rowOfDoughnut)
      })
    }
  })
})

//GET STATS FOR LINE CHART
service.get('/line', (request, response) => {
  const query = "SELECT DATE_FORMAT(checkedTime, '%Y-%m') AS month, COUNT(*) AS checkouts FROM FormResponses WHERE blStatus = 0 GROUP BY month ORDER BY month;"
  connection.query(query, (error, rows) => {
    if (error) {
      response.status(500);
      response.json({
        ok: false,
        results: error.message,
      })
    }
    else {
      response.json({
        ok: true,
        results: rows.map(rowOfLineChart)
      })
    }
  })
})

/*
ASK ABOUT HOW THE LATE RETURNER THINGS WORK, DOSE IT GO INTO THE NEXT DAY AND WHAT DOES
RE-ELIGIBLE MEAN
CAN I EVEN CONNECT THIS APP WITH GOOGLE APIS TO LOCK CERTAIN LAPTOPS?
*/


/*
THERE ARE POST REQUESTS FROM HERE ON OUT
*/

//UPLOAD INFORMATION ABOUT BLOCK LOANER
service.post('/blockLoaners', (request, response) => {
  if (request.body.hasOwnProperty('loanerNumber') &&
  request.body.hasOwnProperty('id') &&
  request.body.hasOwnProperty('serialNumber') &&
  request.body.hasOwnProperty('blStatus')) {
    //PUT THE PARAMETERS HERE IN SAME ORDER
    const parameters = [
      parseInt(request.body.loanerNumber),
      parseInt(request.body.id),
      request.body.serialNumber,
      parseInt(request.body.blStatus)
    ];
    
    //PUT THE QUERY HERE IN THE SAME ORDER
    const query = 'INSERT INTO BlockLoaners (loanerNumber, id, serialNumber, blStatus) VALUES (?, ?, ?, ?)';
    connection.query(query, parameters, (error, result) => {
      if (error) {
        response.status(500);
        response.json({
          ok: false,
          results: error.message,
        });
      }
      else {
        response.json({
          ok: true,
          result: result.insertId,
        });
      }
    });
  }
  else {
    response.status(400);
    response.json({
      ok: false,
      results: 'YOU DIDN"T PUT IN THE CORRECT VALUES FOR BLOCK LOANERS, CHECK THEM AGAIN!!!',
    });
  }
});
//UPLOAD INFORMATION ABOUT A SUTDENT
service.post('/student', (request, response) => {
  if (request.body.hasOwnProperty('id') &&
  request.body.hasOwnProperty('email') &&
  request.body.hasOwnProperty('first_name') &&
  request.body.hasOwnProperty('last_name') &&
  request.body.hasOwnProperty('username')) {
    const parameters = [
      parseInt(request.body.id),
      request.body.email,
      request.body.first_name,
      request.body.last_name,
      request.body.username
    ];
    const query = 'INSERT INTO Students (id, email, first_name, last_name, username) VALUES (?, ?, ?, ?, ?)';
    connection.query(query, parameters, (error, result) => {
      if (error) {
        response.status(500);
        response.json({
          ok: false,
          results: error.message,
        });
      }
      else {
        response.json({
          ok: true,
          result: result.insertId,
        });
      }
    });
  }
  else {
    response.status(400);
    response.json({
      ok: false,
      results: 'YOU DIDN"T PUT IN THE CORRECT VALUES FOR STUDENTS, CHECK THEM AGAIN!!!',
    });
  }
});
//UPLOAD FORM RESPONSES
service.post('/formResponses', (request, response) => {
  if (request.body.hasOwnProperty('blStatus') &&
      request.body.hasOwnProperty('email') &&
      request.body.hasOwnProperty('reason') &&
      request.body.hasOwnProperty('blockLoaner')) {
    const parameters = [
      parseInt(request.body.blStatus),
      request.body.email,
      request.body.reason,
      parseInt(request.body.blockLoaner)
    ];
    const query = 'INSERT INTO FormResponses (checkedTime, blStatus, email, reason, blockLoaner) VALUES (CURRENT_TIMESTAMP, ?, ?, ?, ?)';
    connection.query(query, parameters, (error, result) => {
      if (error) {
        response.status(500);
        response.json({
          ok: false,
          results: error.message,
        });
      }
      else {
        response.json({
          ok: true,
          result: result.insertId,
        });
      }
    });
  }
  else {
    response.status(400);
    response.json({
      ok: false,
      results: "SOMETHING IS WRONG, CHECK THE DATA",
    });
  }
});

/*
THIS IS WHERE THE PATCH REQUESTS START, SHOULD BE UPDATING BLOCK LOANERS IN CASE THEY BREAK,
AND OTHER THINGS I WILL THINK OF AT SOME POINT
*/

//THIS IS FOR UPDATING THE STATUS OF A BLOCK LOANER FOR CHECK INS AND CHECK OUTS
service.patch('/blockLoanerOut/:loanerNumber', (request, response) => {
  const parameters = [
    parseInt(request.params.loanerNumber)
  ];

  const query = 'UPDATE BlockLoaners SET blStatus = 0 WHERE loanerNumber = ?';
  connection.query(query, parameters, (error, result) => {
    if (error) {
      response.status(404);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: 'Loaner status updated successfully!'
      })
    }
  })
})

service.patch('/blockLoanerIn/:loanerNumber', (request, response) => {
  const parameters = [
    parseInt(request.params.loanerNumber)
  ];

  const query = 'UPDATE BlockLoaners SET blStatus = 1 WHERE loanerNumber = ?';
  connection.query(query, parameters, (error, result) => {
    if (error) {
      response.status(404);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: 'Loaner status updated successfully!'
      })
    }
  })
})

// THIS IS FOR UPDATING AN ENTIRE BLOCK LOANER IN CASE IT BREAKS OR SOMETHING
service.patch('/blockLoaners/:loanerNumber', (request, response) => {
  const parameters = [
    parseInt(request.body.id),
    request.body.serialNumber,
    parseInt(request.params.loanerNumber),
  ];

  const query = 'UPDATE BlockLoaners SET id = ?, serialNumber = ? WHERE loanerNumber = ?';
  connection.query(query, parameters, (error, result) => {
    if (error) {
      response.status(404);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: 'BLOCK LOANER UPDATED SUCCESSFULLY!!!'
      });
    }
  });
});

// DELETE REQUESTS START HERE

// THIS IS WHERE BLOCK LOANERS GET DELETED FOR SOME REASON, MAYBE GOOD
service.delete('/blockLoanerDelete/:loanerNumber', (request, response) => {
  const parameters = [
    parseInt(request.params.loanerNumber)
  ]

  const query = 'DELETE FROM BlockLoaners WHERE loanerNumber = ?';
  connection.query(query, parameters, (error, result) => {
    if (error) {
      response.status(404);
      response.json({
        ok: false,
        results: error.message,
      });
    }
    else {
      response.json({
        ok: true,
        results: 'Block Loaner deleted successfully!'
      });
    }
  })
});

// THIS IS WHERE BLOCK LOANERS ARE LOCKED AND UNLOCKED, TESTING THIS OUT BEFORE DEPLOYING IT ON THE WEBSITE

// LOCK SPECIFIC BLOCK LOANER
service.post('/lockBlockLoaner', (request, response) => {
  const {assetID} = request.body;
  admin.chromeosdevices
    .list({customerId: 'my_customer', query: `asset_id:${assetID}`})
    .then((listResponse) => {
      const exDevice = (listResponse.data.chromeosdevices || []).filter(
        (device) => device.annotatedAssetId?.toLowerCase() === assetID.trim().toLowerCase()
      );

      // check to see if only 1 device was found
      if (exDevice.length !== 1) {
        response.status(404).json({
          error: exDevice.length === 0 ? 'Device Not Found' : 'Multiple Devices With Same Asset ID Found',
        });
        return;
      }
      // lock the device
      return admin.customer.devices.chromeos.batchChangeStatus({
        customerId: 'my_customer',
        requestBody: {
          deviceIds: [exDevice[0].deviceId],
          changeChromeOsDeviceStatusAction: 'CHANGE_CHROME_OS_DEVICE_STATUS_ACTION_DISABLE',
        },
      }).then(() => exDevice[0].serialNumber);
    })
    .then((serialNumber) => {
      if (serialNumber) {
        response.json({success: true, serialNumber});
      }
    })
    .catch ((error) => {
      if (!response.headersSent) {
        response.status(500).json({error: error.message})
      }
    });
});

//UNLOCK SPECIFIC BLOCK LOANER
service.post('/unlockBlockLoaner', (request, response) => {
  const {assetID} = request.body;
  admin.chromeosdevices
    .list({customerId: 'my_customer', query: `asset_id:${assetID}`})
    .then((listResponse) => {
      const exDevice = (listResponse.data.chromeosdevices || []).filter(
        (device) => device.annotatedAssetId?.toLowerCase() === assetID.trim().toLowerCase()
      );

      if (exDevice.length !== 1) {
        response.status(404).json({
          error: exDevice.length === 0 ? 'Device Not Found' : 'Multiple Devices With Same Asset ID Found',
        });
        return;
      }
      return admin.customer.devices.chromeos.batchChangeStatus({
        customerId: 'my_customer',
        requestBody: {
          deviceIds: [exDevice[0].deviceId],
          changeChromeOsDeviceStatusAction: 'CHANGE_CHROME_OS_DEVICE_STATUS_ACTION_REENABLE',
        },
      }).then(() => exDevice[0].serialNumber);
    })
    .then((serialNumber) => {
      if (serialNumber) {
        response.json({success: true, serialNumber});
      }
    })
    .catch ((error) => {
      if (!response.headersSent) {
        response.status(500).json({error: error.message})
      }
    });
});


// PORT THE PROGRAM IS ALIVE ON

const port = 8079;
service.listen(port, () => {
  console.log(`I am alive on port ${port}!`);
});
