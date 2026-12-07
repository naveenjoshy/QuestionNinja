import { useState, useRef } from 'react';

// Message for a logo file that is not allowed, or null when the file is fine
export function logoFileError(file) {
  if (!file.type.startsWith('image/')) return 'Please select a valid image file (PNG, JPEG, etc.).';
  if (file.size > 3 * 1024 * 1024) return 'Selected image exceeds the 3MB size limit. Please choose a smaller image.'; // 3MB limit
  return null;
}

// Logo upload, removal, and drag/resize on the paper
export function useLogoEditor(branding, setBranding) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const resizeStart = useRef({ x: 0, width: 0 });

  // Handle Logo Upload with validation
  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const error = logoFileError(file);
      if (error) {
        alert(error);
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        setBranding(prev => ({
          ...prev,
          logo: uploadEvent.target.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
    setBranding(prev => ({ ...prev, logo: null }));
  };

  // Logo pointer events (Custom Drag / Resize logic)
  const handleLogoPointerDown = (e) => {
    if (e.target.classList.contains('resize-handle')) {
      setIsResizing(true);
      resizeStart.current = {
        x: e.clientX,
        y: e.clientY,
        width: branding.logoWidth || 100,
        height: branding.logoHeight || 100
      };
    } else {
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX - branding.logoPos.x,
        y: e.clientY - branding.logoPos.y
      };
    }
    e.target.setPointerCapture(e.pointerId);
  };

  const handleLogoPointerMove = (e) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.current.x;
      const newY = e.clientY - dragStart.current.y;
      setBranding(prev => ({
        ...prev,
        logoPos: { x: newX, y: newY }
      }));
    } else if (isResizing) {
      const deltaX = e.clientX - resizeStart.current.x;
      const deltaY = e.clientY - resizeStart.current.y;
      const newWidth = Math.max(40, Math.min(400, resizeStart.current.width + deltaX));
      const newHeight = Math.max(40, Math.min(400, resizeStart.current.height + deltaY));
      setBranding(prev => ({
        ...prev,
        logoWidth: newWidth,
        logoHeight: newHeight
      }));
    }
  };

  const handleLogoPointerUp = (e) => {
    setIsDragging(false);
    setIsResizing(false);
    e.target.releasePointerCapture(e.pointerId);
  };

  return { isDragging, handleLogoUpload, removeLogo, handleLogoPointerDown, handleLogoPointerMove, handleLogoPointerUp };
}
