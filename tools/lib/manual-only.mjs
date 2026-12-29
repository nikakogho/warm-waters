// Imported before side effects in desktop, bake and packaging entry points.
// Node's test discovery may execute every top-level tools script concurrently.
if(process.env.NODE_TEST_CONTEXT || process.execArgv.includes('--test'))
 throw Error('Manual tool under node --test. Use npm test for CPU checks or node tools/gpu.mjs tools/test-NAME.mjs for one native run.');
