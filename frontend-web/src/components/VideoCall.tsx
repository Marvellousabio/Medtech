import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Peer from 'simple-peer';
import './VideoCall.css';

interface VideoCallProps {
  appointmentId: string;
  onClose: () => void;
}

const VideoCall: React.FC<VideoCallProps> = ({ appointmentId, onClose }) => {
  const { user, userProfile } = useAuth();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [peer, setPeer] = useState<Peer.Instance | null>(null);
  const [connected, setConnected] = useState(false);
  const [calling, setCalling] = useState(false);
  const [error, setError] = useState('');

  const myVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Get user media
    const getMedia = async () => {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true
        });
        setStream(mediaStream);

        if (myVideoRef.current) {
          myVideoRef.current.srcObject = mediaStream;
        }
      } catch (err) {
        setError('Failed to access camera/microphone');
        console.error('Media access error:', err);
      }
    };

    getMedia();

    // Connect to signaling server
    const ws = new WebSocket(import.meta.env.VITE_SIGNALING_SERVER_URL || 'ws://localhost:8080');
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('Connected to signaling server');
      ws.send(JSON.stringify({
        type: 'join-room',
        roomId: appointmentId,
        userId: user?.uid
      }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleSignalingMessage(data);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setError('Connection failed');
    };

    return () => {
      // Cleanup
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (peer) {
        peer.destroy();
      }
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [appointmentId, user?.uid]);

  const handleSignalingMessage = (data: any) => {
    switch (data.type) {
      case 'room-joined':
        console.log('Joined room:', data);
        break;

      case 'participant-joined':
        if (!calling && userProfile?.role === 'doctor') {
          // Doctor initiates call to patient
          initiateCall(data.participantId);
        }
        break;

      case 'participant-left':
        setConnected(false);
        if (peer) {
          peer.destroy();
          setPeer(null);
        }
        break;

      case 'offer':
        handleOffer(data);
        break;

      case 'answer':
        if (peer) {
          peer.signal(data);
        }
        break;

      case 'ice-candidate':
        if (peer) {
          peer.signal(data);
        }
        break;
    }
  };

  const initiateCall = (targetUserId: string) => {
    if (!stream) return;

    setCalling(true);
    const newPeer = new Peer({
      initiator: true,
      trickle: false,
      stream: stream
    });

    newPeer.on('signal', (data) => {
      wsRef.current?.send(JSON.stringify({
        roomId: appointmentId,
        from: user?.uid,
        targetId: targetUserId,
        ...data
      }));
    });

    newPeer.on('connect', () => {
      console.log('Peer connected');
      setConnected(true);
      setCalling(false);
    });

    newPeer.on('stream', (remoteStream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
    });

    newPeer.on('error', (err) => {
      console.error('Peer error:', err);
      setError('Connection failed');
      setCalling(false);
    });

    setPeer(newPeer);
  };

  const handleOffer = (data: any) => {
    if (!stream) return;

    const newPeer = new Peer({
      initiator: false,
      trickle: false,
      stream: stream
    });

    newPeer.on('signal', (signalData) => {
      wsRef.current?.send(JSON.stringify({
        roomId: appointmentId,
        from: user?.uid,
        targetId: data.from,
        ...signalData
      }));
    });

    newPeer.on('connect', () => {
      console.log('Peer connected');
      setConnected(true);
    });

    newPeer.on('stream', (remoteStream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
    });

    newPeer.on('error', (err) => {
      console.error('Peer error:', err);
      setError('Connection failed');
    });

    newPeer.signal(data);
    setPeer(newPeer);
  };

  const toggleAudio = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
      }
    }
  };

  const toggleVideo = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
      }
    }
  };

  return (
    <div className="video-call-overlay">
      <div className="video-call-container">
        <div className="video-call-header">
          <h3>Video Call</h3>
          <button className="close-call-btn" onClick={onClose}>×</button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="video-container">
          <div className="remote-video-container">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="remote-video"
            />
            {!connected && (
              <div className="waiting-message">
                {calling ? 'Calling...' : 'Waiting for connection...'}
              </div>
            )}
          </div>

          <div className="local-video-container">
            <video
              ref={myVideoRef}
              autoPlay
              playsInline
              muted
              className="local-video"
            />
          </div>
        </div>

        <div className="call-controls">
          <button className="control-btn audio-btn" onClick={toggleAudio}>
            🎤
          </button>
          <button className="control-btn video-btn" onClick={toggleVideo}>
            📹
          </button>
          <button className="control-btn end-call-btn" onClick={onClose}>
            📞 End Call
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoCall;