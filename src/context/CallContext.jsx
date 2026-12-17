import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  supportsAudioOutputSelection,
} from 'livekit-client';
import { callsApi } from '../api/calls.js';
import { useSocket } from './SocketContext.jsx';
import {
  playCallEndCue,
  startIncomingRingtone,
  startRingbackTone,
  stopAllCallTones,
} from '../utils/callAudio.js';

const CallContext = createContext(null);

function normalizePeer(raw) {
  if (!raw) return null;
  return {
    id: raw.id || '',
    name: raw.name || raw.fullName || raw.username || 'Member',
    username: raw.username || '',
    avatar: raw.avatar || raw.avatarUrl || null,
  };
}

function describeMediaError(err, kind = 'camera/microphone') {
  const name = err?.name || '';
  const msg = String(err?.message || '').toLowerCase();

  if (
    name === 'NotAllowedError' ||
    name === 'PermissionDeniedError' ||
    msg.includes('permission')
  ) {
    return `Permission denied for ${kind}. Enable ${kind} access in Android App Settings to use calling.`;
  }
  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    msg.includes('not found')
  ) {
    return `No ${kind} device was detected on this device.`;
  }
  if (
    name === 'NotReadableError' ||
    name === 'TrackStartError' ||
    msg.includes('in use')
  ) {
    return `Your ${kind} is currently being used by another app.`;
  }
  if (name === 'OverconstrainedError') {
    return `Unable to start ${kind} with the requested resolution.`;
  }
  return err?.message || `Unable to access ${kind}.`;
}

export function CallProvider({ children }) {
  const { socket, connected } = useSocket();

  const [callState, setCallState] = useState('idle'); // idle | outgoing | incoming | connecting | active
  const [isMinimized, setIsMinimized] = useState(false);
  const [callType, setCallType] = useState('voice'); // voice | video
  const [remoteUser, setRemoteUser] = useState(null);
  const [callId, setCallId] = useState(null);
  const [dmRoomId, setDmRoomId] = useState(null);
  const [roomName, setRoomName] = useState(null);
  const [durationSec, setDurationSec] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);

  const [isRemoteMuted, setIsRemoteMuted] = useState(false);
  const [isRemoteCameraOn, setIsRemoteCameraOn] = useState(false);
  const [activeSpeakers, setActiveSpeakers] = useState({ local: false, remote: false });

  const [localVideoTrack, setLocalVideoTrack] = useState(null);
  const [remoteVideoTrack, setRemoteVideoTrack] = useState(null);
  const [connectionState, setConnectionState] = useState(ConnectionState.Disconnected);
  const [callToast, setCallToast] = useState(null);

  const roomRef = useRef(null);
  const sessionSeqRef = useRef(0);
  const durationIntervalRef = useRef(null);
  const toastTimerRef = useRef(null);
  const remoteAudioContainerRef = useRef(null);
  const stateRef = useRef({
    callState: 'idle',
    callId: null,
    dmRoomId: null,
    roomName: null,
    callType: 'voice',
    remoteUser: null,
  });

  stateRef.current = {
    callState,
    callId,
    dmRoomId,
    roomName,
    callType,
    remoteUser,
  };

  const showCallToast = useCallback((message, type = 'info') => {
    clearTimeout(toastTimerRef.current);
    const id = Date.now();
    setCallToast({ id, message, type });
    toastTimerRef.current = setTimeout(() => {
      setCallToast((cur) => (cur?.id === id ? null : cur));
    }, 4500);
  }, []);

  const dismissCallToast = useCallback(() => {
    clearTimeout(toastTimerRef.current);
    setCallToast(null);
  }, []);

  const stopDurationTicker = useCallback(() => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }
  }, []);

  const clearRemoteAudioElements = useCallback(() => {
    const container = remoteAudioContainerRef.current;
    if (!container) return;
    while (container.firstChild) {
      const child = container.firstChild;
      try {
        if (typeof child.pause === 'function') child.pause();
        child.srcObject = null;
      } catch {
        // Ignore cleanup errors
      }
      child.remove();
    }
  }, []);

  const attachRemoteTrack = useCallback((track) => {
    if (!track) return;
    if (track.kind === Track.Kind.Video) {
      setRemoteVideoTrack(track);
      setIsRemoteCameraOn(true);
    } else if (track.kind === Track.Kind.Audio) {
      const container = remoteAudioContainerRef.current;
      if (!container) return;
      try {
        const el = track.attach();
        el.autoplay = true;
        el.playsInline = true;
        container.appendChild(el);
      } catch {
        // Non-fatal
      }
    }
  }, []);

  const detachRemoteTrack = useCallback((track) => {
    if (!track) return;
    if (track.kind === Track.Kind.Video) {
      setRemoteVideoTrack((cur) => (cur === track ? null : cur));
      setIsRemoteCameraOn(false);
    } else if (track.kind === Track.Kind.Audio) {
      try {
        track.detach().forEach((el) => el.remove());
      } catch {
        // Ignore
      }
    }
  }, []);

  const cleanupLiveKitRoom = useCallback(async () => {
    sessionSeqRef.current += 1;
    stopAllCallTones();
    stopDurationTicker();

    const room = roomRef.current;
    roomRef.current = null;

    if (room) {
      try {
        room.removeAllListeners();
        room.localParticipant?.trackPublications?.forEach((pub) => {
          try {
            pub.track?.stop();
            pub.track?.detach();
          } catch {
            // Ignore
          }
        });
        await room.localParticipant?.setCameraEnabled(false).catch(() => {});
        await room.localParticipant?.setMicrophoneEnabled(false).catch(() => {});
        await room.disconnect(true).catch(() => {});
      } catch {
        // Ignore LiveKit disconnect cleanup errors
      }
    }

    clearRemoteAudioElements();
    setLocalVideoTrack(null);
    setRemoteVideoTrack(null);
    setConnectionState(ConnectionState.Disconnected);
  }, [clearRemoteAudioElements, stopDurationTicker]);

  const resetCallState = useCallback(() => {
    setCallState('idle');
    setIsMinimized(false);
    setCallType('voice');
    setRemoteUser(null);
    setCallId(null);
    setDmRoomId(null);
    setRoomName(null);
    setDurationSec(0);
    setIsMuted(false);
    setIsCameraOn(false);
    setFacingMode('user');
    setIsSpeakerOn(true);
    setIsRemoteMuted(false);
    setIsRemoteCameraOn(false);
    setActiveSpeakers({ local: false, remote: false });
  }, []);

  const terminateLocalSession = useCallback(async () => {
    await cleanupLiveKitRoom();
    resetCallState();
  }, [cleanupLiveKitRoom, resetCallState]);

  const connectLiveKitSession = useCallback(
    async ({ callId: nextCallId, dmRoomId: nextDmRoomId, roomName: nextRoomName, callType: nextCallType }) => {
      await cleanupLiveKitRoom();
      const seq = ++sessionSeqRef.current;

      setCallState('connecting');
      setCallId(nextCallId);
      setDmRoomId(nextDmRoomId);
      setRoomName(nextRoomName);
      setCallType(nextCallType);
      setDurationSec(0);

      let tokenPayload;
      try {
        tokenPayload = await callsApi.getCallToken({
          dmRoomId: nextDmRoomId,
          roomName: nextRoomName,
        });
      } catch (err) {
        if (sessionSeqRef.current !== seq) return;
        showCallToast(err.message || 'Could not initialize call media session.', 'error');
        socket?.emit('call:end', { callId: nextCallId });
        await terminateLocalSession();
        return;
      }

      if (sessionSeqRef.current !== seq) return;

      const room = new Room({
        adaptiveStream: true,
        dynacast: true,
        stopLocalTrackOnUnpublish: true,
        videoCaptureDefaults: {
          facingMode: 'user',
          resolution: VideoPresets.h720.resolution,
        },
        audioCaptureDefaults: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      room.on(RoomEvent.ConnectionStateChanged, (nextConnState) => {
        if (sessionSeqRef.current !== seq) return;
        setConnectionState(nextConnState);
      });

      room.on(RoomEvent.TrackSubscribed, (track, publication) => {
        if (sessionSeqRef.current !== seq) return;
        attachRemoteTrack(track);
        if (track.kind === Track.Kind.Audio) {
          setIsRemoteMuted(Boolean(publication?.isMuted));
        }
      });

      room.on(RoomEvent.TrackUnsubscribed, (track) => {
        if (sessionSeqRef.current !== seq) return;
        detachRemoteTrack(track);
      });

      room.on(RoomEvent.TrackMuted, (pub, participant) => {
        if (sessionSeqRef.current !== seq) return;
        if (participant?.isLocal) {
          if (pub.source === Track.Source.Microphone) setIsMuted(true);
          if (pub.source === Track.Source.Camera) setIsCameraOn(false);
        } else {
          if (pub.source === Track.Source.Microphone) setIsRemoteMuted(true);
          if (pub.source === Track.Source.Camera) setIsRemoteCameraOn(false);
        }
      });

      room.on(RoomEvent.TrackUnmuted, (pub, participant) => {
        if (sessionSeqRef.current !== seq) return;
        if (participant?.isLocal) {
          if (pub.source === Track.Source.Microphone) setIsMuted(false);
          if (pub.source === Track.Source.Camera) setIsCameraOn(true);
        } else {
          if (pub.source === Track.Source.Microphone) setIsRemoteMuted(false);
          if (pub.source === Track.Source.Camera) setIsRemoteCameraOn(true);
        }
      });

      room.on(RoomEvent.LocalTrackPublished, (pub) => {
        if (sessionSeqRef.current !== seq) return;
        if (pub.source === Track.Source.Camera && pub.videoTrack) {
          setLocalVideoTrack(pub.videoTrack);
          setIsCameraOn(true);
        }
      });

      room.on(RoomEvent.LocalTrackUnpublished, (pub) => {
        if (sessionSeqRef.current !== seq) return;
        if (pub.source === Track.Source.Camera) {
          setLocalVideoTrack(null);
          setIsCameraOn(false);
        }
      });

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers) => {
        if (sessionSeqRef.current !== seq) return;
        setActiveSpeakers({
          local: speakers.some((p) => p.isLocal),
          remote: speakers.some((p) => !p.isLocal),
        });
      });

      room.on(RoomEvent.Disconnected, () => {
        if (sessionSeqRef.current !== seq) return;
        terminateLocalSession();
      });

      roomRef.current = room;

      try {
        await room.connect(tokenPayload.url, tokenPayload.token);
      } catch (err) {
        if (sessionSeqRef.current !== seq) {
          await room.disconnect(true).catch(() => {});
          return;
        }
        showCallToast(err.message || 'Could not connect to LiveKit media server.', 'error');
        socket?.emit('call:end', { callId: nextCallId });
        await terminateLocalSession();
        return;
      }

      if (sessionSeqRef.current !== seq) {
        await room.disconnect(true).catch(() => {});
        return;
      }

      // Sync any already-subscribed remote tracks
      room.remoteParticipants.forEach((participant) => {
        participant.trackPublications.forEach((pub) => {
          if (pub.isSubscribed && pub.track) {
            attachRemoteTrack(pub.track);
            if (pub.source === Track.Source.Microphone) {
              setIsRemoteMuted(Boolean(pub.isMuted));
            }
          }
        });
      });

      room.startAudio().catch(() => {});

      // Enable Microphone
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        if (sessionSeqRef.current !== seq) return;
        setIsMuted(false);
      } catch (micErr) {
        if (sessionSeqRef.current !== seq) return;
        setIsMuted(true);
        showCallToast(describeMediaError(micErr, 'microphone'), 'error');
      }

      // Enable Camera when video call
      if (nextCallType === 'video') {
        try {
          const camPub = await room.localParticipant.setCameraEnabled(true, {
            facingMode: 'user',
            resolution: VideoPresets.h720.resolution,
          });
          if (sessionSeqRef.current !== seq) return;
          setFacingMode('user');
          setIsCameraOn(true);
          if (camPub?.videoTrack) setLocalVideoTrack(camPub.videoTrack);
        } catch (camErr) {
          if (sessionSeqRef.current !== seq) return;
          // Retry with unconstrained camera before alerting user
          try {
            const fallbackPub = await room.localParticipant.setCameraEnabled(true);
            if (sessionSeqRef.current !== seq) return;
            setIsCameraOn(true);
            if (fallbackPub?.videoTrack) setLocalVideoTrack(fallbackPub.videoTrack);
          } catch {
            setIsCameraOn(false);
            showCallToast(describeMediaError(camErr, 'camera'), 'warning');
          }
        }
      } else {
        setIsCameraOn(false);
      }

      if (sessionSeqRef.current !== seq) return;

      setCallState('active');
      stopDurationTicker();
      const connectedTs = Date.now();
      durationIntervalRef.current = setInterval(() => {
        setDurationSec(Math.max(0, Math.floor((Date.now() - connectedTs) / 1000)));
      }, 1000);
    },
    [
      attachRemoteTrack,
      cleanupLiveKitRoom,
      detachRemoteTrack,
      showCallToast,
      socket,
      stopDurationTicker,
      terminateLocalSession,
    ]
  );

  // Socket.io Call Signaling Listeners
  useEffect(() => {
    if (!socket) return undefined;

    const handleOutgoing = ({ callId: cid, dmRoomId: roomId, roomName: rName, callType: cType, callee }) => {
      setCallId(cid);
      setDmRoomId(roomId);
      setRoomName(rName);
      setCallType(cType || 'voice');
      if (callee) setRemoteUser(normalizePeer(callee));
      setCallState((prev) => (prev === 'idle' ? 'outgoing' : prev));
      startRingbackTone();
    };

    const handleIncoming = ({ callId: cid, dmRoomId: roomId, roomName: rName, callType: cType, caller }) => {
      const current = stateRef.current;
      if (current.callState === 'active' || current.callState === 'connecting') return;
      if (current.callState === 'incoming' && current.callId === cid) return;

      setCallId(cid);
      setDmRoomId(roomId);
      setRoomName(rName);
      setCallType(cType || 'voice');
      setRemoteUser(normalizePeer(caller));
      setIsMinimized(false);
      setIsSpeakerOn((cType || 'voice') === 'video');
      setCallState('incoming');
      startIncomingRingtone();
    };

    const handleAccepted = ({ callId: cid, dmRoomId: roomId, roomName: rName, callType: cType }) => {
      stopAllCallTones();
      connectLiveKitSession({
        callId: cid,
        dmRoomId: roomId,
        roomName: rName,
        callType: cType || stateRef.current.callType || 'voice',
      });
    };

    const handleDeclined = () => {
      const peerName = stateRef.current.remoteUser?.name || 'User';
      playCallEndCue();
      terminateLocalSession();
      showCallToast(`${peerName} declined the call.`, 'info');
    };

    const handleCancelled = () => {
      stopAllCallTones();
      terminateLocalSession();
      showCallToast('Call cancelled.', 'info');
    };

    const handleMissed = () => {
      playCallEndCue();
      terminateLocalSession();
      showCallToast('No answer · Missed call.', 'info');
    };

    const handleBusy = () => {
      playCallEndCue();
      terminateLocalSession();
      showCallToast('Peer is busy on another call.', 'warning');
    };

    const handleEnded = () => {
      playCallEndCue();
      terminateLocalSession();
    };

    socket.on('call:outgoing', handleOutgoing);
    socket.on('call:incoming', handleIncoming);
    socket.on('call:accepted', handleAccepted);
    socket.on('call:declined', handleDeclined);
    socket.on('call:cancelled', handleCancelled);
    socket.on('call:missed', handleMissed);
    socket.on('call:busy', handleBusy);
    socket.on('call:ended', handleEnded);

    return () => {
      socket.off('call:outgoing', handleOutgoing);
      socket.off('call:incoming', handleIncoming);
      socket.off('call:accepted', handleAccepted);
      socket.off('call:declined', handleDeclined);
      socket.off('call:cancelled', handleCancelled);
      socket.off('call:missed', handleMissed);
      socket.off('call:busy', handleBusy);
      socket.off('call:ended', handleEnded);
    };
  }, [socket, connectLiveKitSession, showCallToast, terminateLocalSession]);

  // Ensure media hardware is released if CallProvider unmounts
  useEffect(() => {
    return () => {
      clearTimeout(toastTimerRef.current);
      cleanupLiveKitRoom();
    };
  }, [cleanupLiveKitRoom]);

  const startCall = useCallback(
    ({ dmRoomId: targetDmRoomId, peer, callType: type = 'voice' }) => {
      if (!socket || !connected) {
        showCallToast('Connecting to chat server… please try again in a second.', 'warning');
        return;
      }
      if (stateRef.current.callState !== 'idle') {
        showCallToast('Finish your current call before starting another.', 'warning');
        return;
      }
      const normalizedPeer = normalizePeer(peer);
      if (!targetDmRoomId || !normalizedPeer?.id) {
        showCallToast('Direct call requires a valid peer conversation.', 'error');
        return;
      }

      setRemoteUser(normalizedPeer);
      setDmRoomId(targetDmRoomId);
      setCallType(type);
      setIsMinimized(false);
      setIsSpeakerOn(type === 'video');
      setCallState('outgoing');
      startRingbackTone();

      socket.emit(
        'call:invite',
        { dmRoomId: targetDmRoomId, calleeId: normalizedPeer.id, callType: type },
        (ack) => {
          if (!ack?.ok) {
            stopAllCallTones();
            resetCallState();
            showCallToast(ack?.error || 'Could not place call.', 'error');
            return;
          }
          setCallId(ack.callId);
          setRoomName(ack.roomName);
          if (ack.callee) setRemoteUser(normalizePeer(ack.callee));
        }
      );
    },
    [socket, connected, resetCallState, showCallToast]
  );

  const acceptCall = useCallback(() => {
    const cid = stateRef.current.callId;
    if (!cid || !socket) return;
    stopAllCallTones();
    setCallState('connecting');

    socket.emit('call:accept', { callId: cid }, (ack) => {
      if (!ack?.ok) {
        showCallToast(ack?.error || 'Unable to answer call.', 'error');
        terminateLocalSession();
      }
    });
  }, [socket, showCallToast, terminateLocalSession]);

  const declineCall = useCallback(() => {
    const cid = stateRef.current.callId;
    stopAllCallTones();
    terminateLocalSession();
    if (cid && socket) {
      socket.emit('call:decline', { callId: cid });
    }
  }, [socket, terminateLocalSession]);

  const cancelCall = useCallback(() => {
    const cid = stateRef.current.callId;
    stopAllCallTones();
    terminateLocalSession();
    if (cid && socket) {
      socket.emit('call:cancel', { callId: cid });
    }
  }, [socket, terminateLocalSession]);

  const endCall = useCallback(() => {
    const cid = stateRef.current.callId;
    const wasActive =
      stateRef.current.callState === 'active' ||
      stateRef.current.callState === 'connecting';

    if (wasActive) {
      playCallEndCue();
    } else {
      stopAllCallTones();
    }

    terminateLocalSession();
    if (cid && socket) {
      socket.emit('call:end', { callId: cid });
    }
  }, [socket, terminateLocalSession]);

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    const targetEnabled = isMuted; // muted === true -> enable mic
    try {
      await room.localParticipant.setMicrophoneEnabled(targetEnabled);
      setIsMuted(!targetEnabled);
    } catch (err) {
      showCallToast(describeMediaError(err, 'microphone'), 'error');
    }
  }, [isMuted, showCallToast]);

  const toggleCamera = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    const targetEnabled = !isCameraOn;
    try {
      const pub = await room.localParticipant.setCameraEnabled(
        targetEnabled,
        targetEnabled
          ? { facingMode, resolution: VideoPresets.h720.resolution }
          : undefined
      );
      setIsCameraOn(targetEnabled);
      if (targetEnabled && pub?.videoTrack) {
        setLocalVideoTrack(pub.videoTrack);
        setCallType('video');
      } else if (!targetEnabled) {
        setLocalVideoTrack(null);
      }
    } catch (err) {
      showCallToast(describeMediaError(err, 'camera'), 'warning');
    }
  }, [facingMode, isCameraOn, showCallToast]);

  const flipCamera = useCallback(async () => {
    const room = roomRef.current;
    if (!room || !isCameraOn) return;
    const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';

    try {
      if (camPub?.videoTrack) {
        await camPub.videoTrack.restartTrack({
          facingMode: nextFacing,
          resolution: VideoPresets.h720.resolution,
        });
        setFacingMode(nextFacing);
        setLocalVideoTrack(camPub.videoTrack);
        return;
      }
    } catch {
      // Fallback below to explicit device cycling if facingMode constraint unsupported
    }

    try {
      const devices = await Room.getLocalDevices('videoinput', false);
      if (devices.length > 1) {
        const currentId = room.getActiveDevice('videoinput');
        const currentIdx = devices.findIndex((d) => d.deviceId === currentId);
        const nextDevice = devices[(currentIdx + 1) % devices.length];
        await room.switchActiveDevice('videoinput', nextDevice.deviceId);
        setFacingMode(nextFacing);
        return;
      }
      showCallToast('Only one camera is available on this device.', 'info');
    } catch (err) {
      showCallToast(describeMediaError(err, 'camera'), 'warning');
    }
  }, [facingMode, isCameraOn, showCallToast]);

  const toggleSpeaker = useCallback(async () => {
    const next = !isSpeakerOn;
    setIsSpeakerOn(next);

    const room = roomRef.current;
    if (!room || !supportsAudioOutputSelection()) return;

    try {
      const outputs = await Room.getLocalDevices('audiooutput', false);
      if (outputs.length > 1) {
        const speakerMatch = outputs.find((d) =>
          next
            ? /speaker|external|default/i.test(d.label)
            : /earpiece|phone|communications|head/i.test(d.label)
        );
        if (speakerMatch) {
          await room.switchActiveDevice('audiooutput', speakerMatch.deviceId);
        }
      }
    } catch {
      // Mobile WebViews often manage routing at OS AudioManager level; state toggle stays clean
    }
  }, [isSpeakerOn]);

  const minimizeCall = useCallback(() => setIsMinimized(true), []);
  const restoreCall = useCallback(() => setIsMinimized(false), []);

  return (
    <CallContext.Provider
      value={{
        callState,
        isMinimized,
        callType,
        remoteUser,
        callId,
        dmRoomId,
        roomName,
        durationSec,
        isMuted,
        isCameraOn,
        facingMode,
        isSpeakerOn,
        isRemoteMuted,
        isRemoteCameraOn,
        activeSpeakers,
        localVideoTrack,
        remoteVideoTrack,
        connectionState,
        callToast,
        startCall,
        acceptCall,
        declineCall,
        cancelCall,
        endCall,
        toggleMute,
        toggleCamera,
        flipCamera,
        toggleSpeaker,
        setIsMinimized,
        minimizeCall,
        restoreCall,
        dismissCallToast,
      }}
    >
      {/* Hidden persistent audio container so remote voice keeps playing when minimized */}
      <div
        ref={remoteAudioContainerRef}
        className="sr-only"
        aria-hidden="true"
      />
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) {
    throw new Error('useCall must be used inside a CallProvider');
  }
  return ctx;
}
