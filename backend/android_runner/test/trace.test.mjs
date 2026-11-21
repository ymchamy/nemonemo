import test from 'node:test';
import assert from 'node:assert/strict';
import { DocumentTrace } from '../src/trace.mjs';

const request = (id, loader, url, extra = {}) => ({ requestId:id, loaderId:loader, frameId:'top', type:'Document', request:{url}, ...extra });
const response = (id, loader, url, status, extra = {}) => ({ requestId:id, loaderId:loader, frameId:'top', type:'Document', response:{url,status}, ...extra });
const commit = (t, loader, url) => t.committed({frame:{id:'top',loaderId:loader,url}});
test('two HTTP redirects are one request chain and preserve 404', () => {
  const t = new DocumentTrace('top');
  t.request(request('r','l','https://a/1'));
  t.request(request('r','l','https://a/2',{redirectResponse:{status:302}}));
  t.request(request('r','l','https://a/3',{redirectResponse:{status:301}}));
  t.response(response('r','l','https://a/3',404)); commit(t,'l','https://a/3');
  const r=t.result('https://a/3'); assert.equal(r.document_status,404); assert.equal(r.http_redirect_count,2);
  assert.equal(r.http_chains.length,1); assert.equal(r.client_navigations.length,0);
});
test('late top-level response, iframe, fetch and uncommitted navigation never replace current status', () => {
  const t=new DocumentTrace('top');
  t.request(request('1','a','https://a/')); t.response(response('1','a','https://a/',403)); commit(t,'a','https://a/');
  t.request(request('2','b','https://b/')); t.response(response('2','b','https://b/',200));
  t.request(request('3','c','https://c/',{frameId:'iframe'})); t.response(response('3','c','https://c/',500,{frameId:'iframe'}));
  t.response(response('1','a','https://a/',500,{type:'Fetch'}));
  assert.equal(t.result('https://a/').document_status,403);
  commit(t,'b','https://b/'); assert.equal(t.result('https://b/').document_status,200);
  assert.equal(t.result('https://b/').client_navigations[0].kind,'client_or_unknown');
});
test('same-document changes retain the original response and do not invent requests', () => {
  const t=new DocumentTrace('top');
  t.request(request('1','a','https://a/')); t.response(response('1','a','https://a/',200)); commit(t,'a','https://a/');
  t.within({frameId:'top',url:'https://a/new',navigationType:'historyApi'});
  t.within({frameId:'top',url:'https://a/new#hash',navigationType:'fragment'});
  const r=t.result('https://a/new#hash'); assert.equal(r.document_status,200); assert.equal(r.document_response_url,'https://a/');
  assert.equal(r.document_url,'https://a/new#hash');
  assert.equal(r.http_chains.length,1); assert.deepEqual(r.same_document_navigations.map(x=>x.kind),['history_api','hash']);
});
test('unknown correlation and network failures remain unknown', () => {
  const t=new DocumentTrace('top'); commit(t,'x','https://a/'); assert.equal(t.result('https://a/').document_status,null);
  t.request(request('1','x','https://a/')); t.response(response('1','x','https://a/',200)); t.failed({requestId:'1'});
  assert.equal(t.result('https://a/').document_status,null);
});
test('document generation changes during capture and trace size is bounded', () => {
  const t=new DocumentTrace('top',2); commit(t,'a','https://a/'); const before=t.snapshot();
  commit(t,'b','https://b/'); assert.notEqual(t.snapshot(),before); commit(t,'c','https://c/'); assert.equal(t.truncated,true);
});
