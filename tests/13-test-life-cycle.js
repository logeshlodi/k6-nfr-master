/*

Test Life Cycles

*/

//1 - Init
// First init get called, as the name suggest, here you can initilize variables, define options(VU, duration, Thresholds)
// load only once
var counter = 1;

// 2- SetUp
// Called once before load test starts
export function setup() {
  console.log(`Inside SetUp - ${counter}`);
  return "My Name is ABCD";
}

//3 - Default
// It is main function. Entry point for virtual users, virtual user kepps on calling APIs defined here
// It is VU code. It gets called till your test is running
/*
Whats default function - entry point for VU, similar to main function
VU executed code in default function
When code reaches till its last statement in default function, VU gets reset/ restart
In Restart - VU is reset, Cookies gets cleared, TCP connections tear down depending upon configuration
*/
export default function (data) {
  console.log(
    `Inside Default - ${counter} VU=${__VU} ITER=${__ITER} DATA is ${data}`
  );
  counter = counter + 1; // First VU reaches here
}

//4 - Teardown - gets called one default function is over. it is called only once
export function teardown(data) {
  console.log(`Inside Teardown - ${counter} DAtA is ${data}`);
}

/*
Inside Default - 69 VU=3 ITER=68
INFO[0003] Inside Default - 66 VU=4 ITER=65
INFO[0003] Inside Default - 66 VU=8 ITER=65
INFO[0003] Inside Default - 68 VU=9 ITER=67
Counter keeps on increasing in default function


Inside Teardown - 1

In this way you can return data from set up to default and teardown functions 

Debug K6 scripts
1 - USe console.log to print results. we already use this
2 - Use --http-debug full to produce all the logs

Actually I choose wrong script, there are no API calls
so lets select different script

*/
