const express = require('express');
const app = express();
const expressError = require('./expressError');
const PORT = 8080;

// Middleware and route handlers would go here and middleware also used to print a name of error
/*
app.use((req, res) => {
  console.log(" hii, i am Middleware ");
  res.send("Middleware finished");
});
app.use((req, res, next) => {
  console.log(" hii, i am  1st Middleware ");
  next();
  console.log(" 1st Middleware after next ");
});
app.use((req, res, next) => {
  console.log(" hii, i am  2nd Middleware ");
  next();// rerurn next ke baad kuchhh bhi likhe print nhi hota h
});
app.use((req, res, next) => {
  console.log(" hii, i am  3rd Middleware ");
  next();
});
*/
 



/*
app.use((req, res, next) => {
  console.log(req.method);
  next();
});
// logger middleware
app.use((req, res, next) => {
  req.time = Date.now();
  console.log(req.method,req.time);
  next();
});
*/

//route handlers
app.get('/', (req, res) => {
  res.send('Hello World!');
});






/*
app.use((req, res, next) => {
 let {token}=req.query;
  if(token==='12345'){
    next();
  }
  res.send('Unauthorized User, access denied');
});
app.get('/api', (req, res) => {
  res.send('some data');
});
*/
  





/*
// token middleware

const tokenMiddleware = (req, res, next) => {
  let { token } = req.query;

  if (token === '12345') {
    next();
  }
   else {
    res.send('Unauthorized User, access denied');
  }
};
*/






//****************************************************EXPRESS ERROR HANDLING */

//handing  error in middleware in express
/*
const tokenMiddleware = (req, res, next) => {
  let { token } = req.query;

  if (token === '12345') {
    next();
  }
   else {
    throw new Error('Unauthorized User, access denied');
  }
};
app.get('/api', tokenMiddleware, (req, res) => {
  res.send('some data');
});
*/






// custom error in middleware in express
/*
const tokenMiddleware = (req, res, next) => {
  let { token } = req.query;

  if (token === '12345') {
    next();
  }
   else {
    throw new expressError('Unauthorized User, access denied', 401);
  }
};
app.get('/api', tokenMiddleware, (req, res) => {
  res.send('some data');
});

// custom error-handling middleware
app.use((err, req, res, next) => {
  console.error("------------ERROR----------------");
  res.send(err);
});

// error generater
app.use((err, req, res, next) => {
 let{statusCode=500,message='Something went wrong'}=err;
  res.status(statusCode).send(message);
});
*/


app.get('/about', (req, res) => {
  res.send('About Page');
});





// 404 handler middleware it means agr koi route nhi mila to ye chalega
/*
app.use((req, res) => {
  res.send('404 Not Found');
}
);
*/




/*
//ERROR Class
// create an admin route and send an error with a 403 satus code
app.get('/admin', (req, res) => {
  throw new expressError('You are not an admin', 403);
}
);
// error generater
app.use((err, req, res, next) => {
 let{statusCode=500,message='Something went wrong'}=err;
  res.status(statusCode).send(message);
});
*/





app.get('/err', (req, res) => {
  abcde=abcde+1; // this will cause an error
});

/*
// Error-handling middleware
app.use((err, req, res, next) => {
  console.error("------------ERROR----------------");
  next(err);// pass the error to the next middleware
}
);
*/


/*







// handel async error in express using try catch like any field not fill and sumbit kr diya form ko to yh async error aayga
app.get('/async-err', async (req, res, next) => {
  try {
    let result = await Promise.reject(new expressError('Async Error occurred', 500));
    res.send(result);
  } catch (err) {
    next(err); // pass the error to the error-handling middleware
  }
});

// error generater
app.use((err, req, res, next) => {
 let{statusCode=500,message='Something went wrong'}=err;
  res.status(statusCode).send(message);
});
*/




//without try catch using express-async-errors package
/*
app.get('/async-err', async (req, res, next) => {
  let {id}=req.params;
  let result = await Promise.reject(new expressError('Async Error occurred', 500));
  res.send(result);
}
);
*/





/*
//try catch  asyn errror  handling ka bulky form hai it means isame repetation jyada hoti hai isi ka extended version hai  "WRAPASYNC" jo ki ek function hai jisme hum apna async function pass karte hai aur wo try catch ka kam khud hi kr leta hai AND IT IS ALSO REDUCE THE CODE
const wrapAsync = (fn) => {
  return function (req, res, next) {
    fn(req, res, next).catch(next);
  };
};
app.get('/async-err', wrapAsync(async (req, res, next) => {
  let result = await Promise.reject(new expressError('Async Error occurred', 500));
  res.send(result);
}
));
*/



/*
// error generater
app.use((err, req, res, next) => {
 let{statusCode=500,message='Something went wrong'}=err;
  res.status(statusCode).send(message);
});

*/
















/*******************************MONGOOSE ERRORS HANDLING*********************/

/*
//error handling midddle ware print the name of error
app.use((err,req,next)=>{
  console.log(err.name);
  if(err.name=== ValidationError)
{
  console.log("this is the validation error ple follow the rule");
  }
  next(err);
});
*/



const handleValidationErr=(err)=>{
   console.log("this is the validation error ple follow the rule");
   return err;
  
}
app.use((err,req,next)=>{
  console.log(err.name);
  if(err.name=== ValidationError)
{
 handleValidationErr(err);
  }
  next(err);
});



























 app.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}`);
 });