import {publicConfig, newSession, submitAssessment} from '../engine/assessment.js';

// Pages runs the original assessment engine locally, without a scoring service.
// Clone results to retain the isolated JSON values used by the HTTP version.
export async function requestAssessment(path, data) {
  let body;
  let status = 200;
  if (path === '/api/config' && data === undefined) {
    body = publicConfig();
  } else if (path === '/api/assessment-sessions' && data !== undefined) {
    body = newSession();
  } else if (path === '/api/assessment/submit' && data !== undefined) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      body = {message: '提交格式不正确。'};
      status = 400;
    } else {
      body = await submitAssessment(structuredClone(data));
      status = body.status;
    }
  } else {
    body = {message: '此接口不存在。'};
    status = 404;
  }
  return structuredClone({...body, httpStatus: status});
}
