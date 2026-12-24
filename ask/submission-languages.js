// Only recognised NeetCode source files count as submissions.
const submissionLanguages = {
  c: 'C', cpp: 'C++', cs: 'C#', dart: 'Dart', go: 'Go', java: 'Java',
  js: 'JavaScript', kt: 'Kotlin', php: 'PHP', py: 'Python', rb: 'Ruby',
  rs: 'Rust', scala: 'Scala', sql: 'SQL', swift: 'Swift', ts: 'TypeScript'
};

if (typeof module !== 'undefined') module.exports = submissionLanguages;
