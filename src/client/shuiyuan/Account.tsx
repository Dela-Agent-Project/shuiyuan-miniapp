import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, UserRound } from 'lucide-react';
import { errorMessage, shuiyuanClient } from '../api';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { useShuiyuanState } from './use-shuiyuan';
import { ShuiyuanIcon } from './shuiyuan-icon';
import { useShuiyuan } from './store';

export function Account() {
  const state = useShuiyuanState().data;
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const disconnect = async () => {
    setBusy(true);
    setError(null);
    try {
      const next = await shuiyuanClient.unbind();
      await queryClient.cancelQueries({ queryKey: ['shuiyuan'] });
      queryClient.removeQueries({ queryKey: ['shuiyuan'] });
      useShuiyuan.setState({
        list: { kind: 'latest' },
        reading: null,
        trail: [],
        drafts: {},
        uploads: {},
        readMarks: {},
      });
      queryClient.setQueryData(['shuiyuan', 'state'], next);
      setOpen(false);
    } catch (reason) {
      setError(errorMessage(reason));
    }
    setBusy(false);
  };
  return (
    <>
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-4">
        <ShuiyuanIcon className="size-5 text-ink-2" />
        <span className="text-sm font-medium">水源社区</span>
        <div className="flex-1" />
        {state?.connected ? (
          <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
            <UserRound className="size-3.5" />
            {state.username}
            {!state.canWrite ? <span className="text-xs text-ink-3">只读</span> : null}
          </Button>
        ) : null}
      </div>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!busy) setOpen(value);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>水源账号 · {state?.username}</DialogTitle>
            <DialogDescription>
              {state?.canWrite
                ? '已授权读取和互动。'
                : '当前账号保留了原来的只读授权。回复、点赞、收藏和私信需要先断开，再在水源确认读取与写入权限。'}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-ink-2">
            断开会撤销这份 App 授权，并清除本次阅读缓存和回复草稿。
          </p>
          {state?.warning ? <output className="text-sm text-danger">{state.warning}</output> : null}
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button variant="destructive" disabled={busy} onClick={() => void disconnect()}>
              <LogOut className="size-4" />
              {busy ? '正在撤销…' : '断开并撤销授权'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
