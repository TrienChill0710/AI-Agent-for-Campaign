import { useEffect, useState } from 'react';
import { BreakpointEnum } from '@/enums/global.enum';

const useWindowSize = () => {
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const [windowHeight, setWindowHeight] = useState<number>(0);
  const [windowWidth, setWindowWidth] = useState<number>(0);
  const [smallDeviceWidth, setSmallDeviceWidth] = useState<boolean>(false);
  const [isTablet, setIsTablet] = useState<boolean>(false);

  useEffect(() => {
    function handleResize() {
      const width = window.innerWidth;

      setIsMobile(width < BreakpointEnum.MD);
      setIsTablet(width >= 768 && width < 1024);
      setWindowHeight(window.innerHeight);
      setWindowWidth(width);
      setSmallDeviceWidth(width < 375);
    }
    handleResize();

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return { isMobile, isTablet, windowHeight, windowWidth, smallDeviceWidth };
};

export default useWindowSize;
