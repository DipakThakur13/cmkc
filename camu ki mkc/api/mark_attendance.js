

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const stu_profiles = [
  {
    username: 'e23cseu0669@bennett.edu.in',
    password: 'ykmVjYJK',
    name: 'Abhishek Sharma',
    category: ['Automata', 'AI'],
  },
];

async function getCookies(username, password) {
  const headers = {
    'accept': 'application/json, text/plain, */*',
    'accept-language': 'en-GB,en;q=0.8',
    'clienttzofst': '330',
    'content-type': 'application/json',
    'origin': 'https://student.bennetterp.camu.in',
    'priority': 'u=1, i',
    'referer': 'https://student.bennetterp.camu.in/v2/?id=663474b11dd0e9412a1f793f',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin',
    'sec-gpc': '1',
  };
  const json_data = {
    dtype: 'M',
    Email: username,
    pwd: password,
  };
  const response = await fetch('https://student.bennetterp.camu.in/login/validate', {
    method: 'POST',
    headers,
    body: JSON.stringify(json_data),
  });
  const data = await response.json();
  const stu_id = data.output.data.logindetails.Student[0].StuID;
  const setCookie = response.headers.get('set-cookie');
  const cookie = setCookie.split(';')[0].split('=')[1];
  return { cookie, stu_id };
}

async function markAttendance(stu_id, cookie, qr_code) {
  const cookies = `connect.sid=${cookie}`;
  const headers = {
    'accept': 'application/json, text/plain, */*',
    'accept-language': 'en-GB,en;q=0.8',
    'clienttzofst': '330',
    'content-type': 'application/json',
    'origin': 'https://student.bennetterp.camu.in',
    'priority': 'u=1, i',
    'referer': 'https://student.bennetterp.camu.in/v2/timetable',
    'sec-fetch-dest': 'empty',
    'sec-fetch-mode': 'cors',
    'sec-fetch-site': 'same-origin',
    'sec-gpc': '1',
    'cookie': cookies,
  };
  const json_data = {
    attendanceId: qr_code,
    StuID: stu_id,
    offQrCdEnbld: true,
  };
  const response = await fetch('https://student.bennetterp.camu.in/api/Attendance/record-online-attendance', {
    method: 'POST',
    headers,
    body: JSON.stringify(json_data),
  });
  const data = await response.json();
  return data.output.data.code;
}

async function processStudent(student, qr_code) {
  try {
    const { cookie, stu_id } = await getCookies(student.username, student.password);
    const response = await markAttendance(stu_id, cookie, qr_code);
    return `${student.name}: ${response}\n`;
  } catch (e) {
    return `${student.name}: Error - ${e.message}\n`;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }
  const { category, qr_code } = req.body;
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');

  // Stream results as they complete
  const students = stu_profiles.filter(s => s.category.includes(category));
  if (students.length === 0) {
    res.write('No students found for this category.\n');
    res.end();
    return;
  }

  // Run all in parallel
  await Promise.all(students.map(async (student) => {
    const result = await processStudent(student, qr_code);
    res.write(result);
  }));
  res.end();
}
