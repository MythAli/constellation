/*
A component that shows while the website is loading for the first time. The hosted backend goes to sleep when
nobody is using it, so this lets the user know if it needs extra time to wake up.
*/

// LIBRARY IMPORTS
import { useEffect, useState } from "react";

// CSS IMPORTS
import classes from "./GlobalLoader.module.css";

// MAIN COMPONENT
const StartUpLoader = () => {
  const [isSlow, setIsSlow] = useState(false); // State for showing the message

  // UseEffect: Show the message if loading takes more than 3 seconds
  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`${classes.overlay} ${classes.start_up}`}>
      <div className={classes.spinner}></div>
      {isSlow && (
        <p className={classes.message} role="status">
          Waking up the server, this can take about a minute.
        </p>
      )}
    </div>
  );
};

export default StartUpLoader;
