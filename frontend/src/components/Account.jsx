import '../stylesheets/Account.css';
import { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'motion/react';
import userAPI from '../api/UserAPI';

const Account = (props) => {
  const { mode, onClose, signedIn, signedInRef, checkIsVerified, checkIntervalRef, userRefresh, onMapClick, setCardDraw } = props;
  const [email, setEmail] = useState("");

  const changeEmail = (e) => {
    setEmail(e.target.value);
  }

  const { mutate: attemptSignIn } = useMutation({
    mutationFn: () => userAPI.signIn(),
    onSuccess: (res) => {
      if (res.data === true) {
        onMapClick();
        checkIsVerified();
      }
    },
  });

  const { mutate: submit, isPending, isSuccess, error: submitError } = useMutation({
    mutationFn: () => {
      if (signedIn) onClose();
      userRefresh();
      return userAPI.sendVerificationEmail(email, mode);
    },
    onSuccess: () => {
      clearInterval(checkIntervalRef.current);
      const interval = setInterval(() => {
        userRefresh();
        if (mode == "signin") attemptSignIn();
        else checkIsVerified();
        if (signedInRef.current) {
          clearInterval(interval);
          checkIntervalRef.current = null;
        }
      }, 1000);
      checkIntervalRef.current = interval;
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || email.length === 0 || isPending || isSuccess) return;
    submit();
  };

  return (
    <div className="accountWindow" onClick={e => e.stopPropagation()}>
      <div className="accountCloseButton" onClick={onClose}>
        <p>CLOSE</p>
      </div>
      <AnimatePresence>
        {(isSuccess && !signedIn) && <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.25, ease: "easeInOut", delay: 0.25 }}}
          exit={{opacity: 0, transition: { duration: 0.25, ease: "easeInOut" }}}
          className="accountWaiting"
        >
          <p className="accountWaitingText">Verification email sent! Please check your email.</p>
        </motion.div>}
      </AnimatePresence>
      <AnimatePresence>
        {signedIn && <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25, ease: "easeInOut", delay: 0.25 }}
          className="accountWaiting"
        >
          <p className="accountWaitingText verifyCompleteText">Verification complete! You can close this window.</p>
        </motion.div>}
      </AnimatePresence>
      <AnimatePresence>
        <motion.form
          animate={{ opacity: (isSuccess || signedIn) ? 0 : 1, pointerEvents: (isSuccess || signedIn) ? "none" : "auto" }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          onSubmit={handleSubmit}
          className="accountForm"
        >
          <h1 className="accountTitle">{mode == "creation" ? "CREATE ACCOUNT" : "SIGN IN"}</h1>
          <p className="accountDescription">{
            mode == "creation"
              ? "Please enter an email address to make a new account. You will receive a verification email. Any existing progress will be placed on this account."
              : "Enter your email to an existing account. You will receive a verification email. Note that any existing progress on this browser will be removed."
            }
          </p>
          <p className="accountEmailLabel">Email Address</p>
          <input className="accountEmailInput" name="email" type="email" autoComplete="email" onChange={changeEmail} />
          {submitError && <p className="accountError" role="alert">
            {submitError.response?.data?.error || submitError.message || "Unable to send verification email. Please try again."}
          </p>}
          <button
            type="submit"
            disabled={!email || email.length === 0 || isPending || isSuccess}
            className={`accountSubmitButton ${(!email || email.length === 0 || isPending || isSuccess) ? "unavailable" : ""}`}
          >
            SUBMIT
          </button>
        </motion.form>
      </AnimatePresence>
    </div>
  );
};

export default Account;
