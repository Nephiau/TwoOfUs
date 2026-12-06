/**
 * TwoOfUs — the camera component (WS1).
 *
 * THIS IS THE ONLY FILE THAT MAY IMPORT react-webcam. react-webcam@7.2.0 is
 * unmaintained, so it is kept behind this seam: swapping it for raw
 * `getUserMedia` + `<video playsInline muted autoPlay>` must stay a one-file
 * change. Consumers talk to this component through a ref that exposes `.video`.
 */

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from "react";
import Webcam from "react-webcam";

/**
 * Map a getUserMedia failure to one of the §10 codes.
 * Order matters: NotAllowedError covers both "denied" and "no device in a
 * sandboxed iframe", and an insecure context reports NotAllowedError on some
 * browsers — so the context check comes first.
 */
export function mapCameraError(error) {
  if (typeof window !== "undefined" && window.isSecureContext === false) {
    return "CAM_INSECURE_CONTEXT";
  }
  const name = error && typeof error === "object" ? error.name : "";
  const message = error && typeof error === "object" ? String(error.message || "") : "";

  if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
    return "CAM_PERMISSION_DENIED";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return "CAM_NOT_FOUND";
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return "CAM_NOT_FOUND";
  }
  if (name === "NotReadableError" || name === "TrackStartError") return "CAM_BUSY";
  if (name === "TypeError" || /getUserMedia/i.test(message)) return "CAM_UNSUPPORTED";
  return "CAM_NOT_FOUND";
}

function mediaSupported() {
  if (typeof navigator === "undefined") return false;
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
    return false;
  }
  return true;
}

/**
 * @param {{className?: string, onReady?: () => void,
 *          onError?: (code: string) => void}} props
 * @param {import("react").Ref<{video: HTMLVideoElement|null}>} ref
 */
const CameraView = forwardRef(function CameraView(
  { className, onReady, onError, style, ...rest },
  ref,
) {
  const webcamRef = useRef(null);
  const readyFired = useRef(false);
  const errorFired = useRef(false);
  const pollRef = useRef(0);
  const timeoutRef = useRef(0);
  const mounted = useRef(true);

  // Callbacks live in refs so a parent re-render (new inline handler identity)
  // never tears down the mount effect — tearing it down would kill the
  // "wait for videoWidth" poll and `onReady` would never fire.
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  // Expose the underlying instance: callers read `camRef.current.video`.
  useImperativeHandle(ref, () => ({
    get video() {
      return webcamRef.current ? webcamRef.current.video : null;
    },
    get stream() {
      return webcamRef.current ? webcamRef.current.stream : null;
    },
    getScreenshot: (dimensions) =>
      webcamRef.current ? webcamRef.current.getScreenshot(dimensions) : null,
  }), []);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = 0;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = 0;
    }
  }, []);

  const emitError = useCallback(
    (code) => {
      if (errorFired.current) return;
      errorFired.current = true;
      stopPolling();
      if (typeof onErrorRef.current === "function") onErrorRef.current(code);
    },
    [stopPolling],
  );

  const handleUserMedia = useCallback(() => {
    errorFired.current = false;
    if (readyFired.current) return;
    stopPolling();
    // getUserMedia resolved, but the element may not have decoded a frame yet.
    // Poll briefly so `onReady` fires exactly once, with real dimensions.
    pollRef.current = setInterval(() => {
      if (!mounted.current) {
        stopPolling();
        return;
      }
      const video = webcamRef.current ? webcamRef.current.video : null;
      if (video && video.videoWidth > 0 && video.videoHeight > 0) {
        readyFired.current = true;
        stopPolling();
        if (typeof onReadyRef.current === "function") onReadyRef.current();
      }
    }, 100);
    // Give up silently after 10 s rather than polling forever.
    timeoutRef.current = setTimeout(stopPolling, 10000);
  }, [stopPolling]);

  const handleUserMediaError = useCallback(
    (error) => {
      emitError(mapCameraError(error));
    },
    [emitError],
  );

  useEffect(() => {
    mounted.current = true;
    if (!mediaSupported()) {
      // react-webcam would throw in its legacy branch without mediaDevices.
      emitError(
        typeof window !== "undefined" && window.isSecureContext === false
          ? "CAM_INSECURE_CONTEXT"
          : "CAM_UNSUPPORTED",
      );
    }
    return () => {
      mounted.current = false;
      stopPolling();
    };
  }, [emitError, stopPolling]);

  if (!mediaSupported()) {
    // Render the video element anyway (cheap, keeps layout stable) but do not
    // mount react-webcam, which cannot succeed here.
    return (
      <div className={className} data-camera="unsupported" style={style}>
        <video playsInline muted aria-hidden="true" />
      </div>
    );
  }

  return (
    <Webcam
      {...rest}
      ref={webcamRef}
      audio={false}
      mirrored
      screenshotFormat="image/jpeg"
      videoConstraints={{ facingMode: "user" }}
      playsInline
      className={className}
      style={style}
      onUserMedia={handleUserMedia}
      onUserMediaError={handleUserMediaError}
    />
  );
});

export default CameraView;
