import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
export function useResource(path) {
  const [data,setData] = useState([]), [loading,setLoading] = useState(true), [error,setError] = useState('');
  const reload = useCallback(async () => { setLoading(true); setError(''); try { setData(await api(path)); } catch(e) { setError(e.message); } finally { setLoading(false); } }, [path]);
  useEffect(()=>{ reload(); },[reload]);
  return { data, loading, error, reload };
}
export function useAction() {
  const [busy,setBusy] = useState(false), [error,setError] = useState(''), [success,setSuccess] = useState('');
  const run = async (fn, message) => { setBusy(true);setError('');setSuccess('');try { await fn();setSuccess(message);return true; } catch(e) {setError(e.message);return false;} finally {setBusy(false);} };
  return { busy,error,success,run,setError,setSuccess };
}
