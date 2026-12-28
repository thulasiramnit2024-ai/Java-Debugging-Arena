import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Save, Send, Clock3, Lock } from 'lucide-react';
import api from '../api';
import { getArenaSocket } from '../socket';

const categories = ['Syntax Errors','Compilation Errors','Logical Errors','Runtime Errors','Data Type Errors','Array Errors','String Errors','Method Errors','Constructor Errors','Inheritance Errors','Polymorphism Errors','Exception Handling Errors','Collection Errors','Other Java Errors'];

export default function Workspace({ user }) {
  const { roomId } = useParams();
  const [room, setRoom] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [form, setForm] = useState({ line: '', category: '', description: '', correction: '' });
  const [drafts, setDrafts] = useState([]);
  const [message, setMessage] = useState('');
  const question = questions[index];
  useEffect(() => {
    api.get('/questions').then(r => setQuestions(r.data)).catch(() => setQuestions([]));
    if (roomId) api.get('/rooms').then(r => setRoom(r.data.find(x => x._id === roomId) || null));
    api.get('/submissions').then(r => setDrafts(r.data)).catch(() => {});
  }, [roomId]);
  useEffect(() => {
    if (!question) return;
    getArenaSocket().emit('presence:update', {
      participantId: user.participantId,
      page: `/workspace/${roomId || ''}`,
      room: roomId,
      roomName: room?.name,
      question: `Question ${question.number}`,
      action: `Viewing ${question.difficulty} question ${question.number}`
    });
  }, [question, roomId, room?.name, user.participantId]);
  useEffect(() => {
    if (!roomId || !form.line && !form.category && !form.description) return;
    const timer = window.setTimeout(() => {
      getArenaSocket().emit('presence:update', {
        participantId: user.participantId,
        page: `/workspace/${roomId}`,
        room: roomId,
        roomName: room?.name,
        question: question ? `Question ${question.number}` : '',
        action: form.description
          ? `Writing an error explanation${form.line ? ` on line ${form.line}` : ''}`
          : form.category ? `Selecting ${form.category}` : 'Entering an error line'
      });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [form.line, form.category, form.description, roomId, room?.name, question, user.participantId]);

  async function save(draft) {
    if (!roomId || !question) { setMessage('Join a room before submitting an error.'); return; }
    setMessage('');
    try {
      const level = question.difficulty;
      await api.post('/submissions', { room: roomId, question: question._id, level, line: Number(form.line), category: form.category, description: form.description, correction: form.correction, draft });
      getArenaSocket().emit('presence:update', {
        participantId: user.participantId,
        page: `/workspace/${roomId}`,
        room: roomId,
        roomName: room?.name,
        question: `Question ${question.number}`,
        action: draft ? 'Saved an error draft' : `Submitted line ${form.line} for evaluation`
      });
      setMessage(draft ? 'Draft saved automatically.' : 'Error submitted and evaluated.');
      setForm({ line: '', category: '', description: '', correction: '' });
      const r = await api.get('/submissions'); setDrafts(r.data);
    } catch (e) { setMessage(e.response?.data?.message || 'Submission failed'); }
  }
  async function remove(id) { await api.delete(`/submissions/${id}`); setDrafts(drafts.filter(d => d._id !== id)); }

  return (
    <div className="workspace-page">
      <div className="workspace-head"><div><p>DEBUGGING WORKSPACE</p><h1>{question ? `Question ${question.number}: ${question.title}` : 'Java Debugging Workspace'}</h1></div>{room?.levelEndsAt ? <div className="timer"><Clock3 /><div><span>TIME REMAINING</span><strong>{new Date(room.levelEndsAt).getTime() > Date.now() ? 'Server timer active' : 'Expired'}</strong></div></div> : <div className="timer muted"><Lock /><div><span>ROOM STATUS</span><strong>{room?.status || 'Join a room'}</strong></div></div>}</div>
      {question ? <div className="workspace-grid">
        <section className="editor-panel panel"><div className="editor-toolbar"><div><b>Challenge.java</b><span>{question.difficulty.toUpperCase()}</span></div><span>{question.configuredErrorCount} errors to identify</span></div><Editor height="520px" defaultLanguage="java" theme="vs-dark" value={question.sourceCode} onChange={() => {}} options={{ readOnly: !question.editable, fontSize: 14, minimap: { enabled: false }, scrollBeyondLastLine: false, lineNumbers: 'on', automaticLayout: true }} /></section>
        <aside className="submission-panel panel"><div className="question-info"><span>{question.difficulty} level</span><p>{question.description}</p></div>
          <div className="submission-head"><h3>Submit an error</h3><button title="Add error" onClick={() => setForm({ line: '', category: '', description: '', correction: '' })}><Plus /></button></div>
          {message && <div className={message.includes('failed') || message.includes('Join') ? 'error' : 'success'}>{message}</div>}
          <div className="form-grid"><label>Line number<input type="number" min="1" value={form.line} onChange={e => setForm({ ...form, line: e.target.value })} placeholder="e.g. 12" /></label><label>Error category<select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}><option value="">Select category</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label></div>
          <label>Identified error<textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Explain the exact issue..." /></label>
          <label>Suggested correction <span>(optional)</span><textarea value={form.correction} onChange={e => setForm({ ...form, correction: e.target.value })} placeholder="How would you fix it?" /></label>
          <div className="submit-actions"><button className="secondary" onClick={() => save(true)}><Save /> Save draft</button><button className="primary" onClick={() => save(false)}><Send /> Submit error</button></div>
          <div className="submitted-list"><h3>Submitted errors <b>{drafts.filter(d => d.question?.number === question.number).length}</b></h3>{drafts.filter(d => d.question?.number === question.number).map(d => <div className="submission-row" key={d._id}><div><strong>Line {d.line}</strong><span>{d.category}</span></div><b className={d.evaluation?.status}>{d.evaluation?.status}</b><button onClick={() => remove(d._id)}><Trash2 /></button></div>)}</div>
        </aside>
      </div> : <div className="panel empty-state"><p>Loading questions...</p></div>}
      <div className="question-nav"><button className="secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft /> Previous</button><span>Question {index + 1} of {questions.length}</span><button className="primary" disabled={index === questions.length - 1} onClick={() => setIndex(index + 1)}>Next <ChevronRight /></button></div>
    </div>
  );
}
