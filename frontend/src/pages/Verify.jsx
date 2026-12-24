import { useSearchParams } from "react-router-dom";
import { useMutation } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import userAPI from '../api/UserAPI.js';

const Verify = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [message, setMessage] = useState(null);

  const { mutate: verifyEmail } = useMutation({
    mutationFn: () => userAPI.verifyEmail(token),
    onSuccess: () => {
      setMessage("Verification successful! You can return to your original window.");
    },
    onError: (err) => {
      setMessage(err.response?.data?.error || err.message);
    }
  });

  useEffect(verifyEmail, []);

  return (
    <h2 className="verifyText">{message || "Verifying..."}</h2>
  );
}

export default Verify;