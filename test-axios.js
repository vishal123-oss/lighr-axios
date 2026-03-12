const axios = require('./index');

// Example 1: Basic GET request

axios.get('http://httpbin.org/get')
  .then(response => {
    console.log('GET Response Status:', response.status);
    console.log('GET Response Data:', response.data);
  })
  .catch(error => {
    console.error('GET Error:', error.message);
  });


// Example 2: Using Interceptors
axios.interceptors.request.use(config => {
  console.log('Request Interceptor 1: Adding custom header');
  config.headers['X-Custom-Header'] = 'GrokBuild';
  return config;
});

axios.interceptors.response.use(response => {
  console.log('Response Interceptor 1: Logging response status', response.status);
  return response;
});

console.log('Axios instance created and interceptors added.');
console.log('Available methods:', Object.keys(axios).filter(k => typeof axios[k] === 'function'));

// Testing instance creation
const instance = axios.create({
  baseURL: 'https://api.example.com'
});
console.log('Custom instance created with baseURL');
