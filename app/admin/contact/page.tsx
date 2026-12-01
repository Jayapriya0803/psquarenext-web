"use client";

import { useEffect, useState } from "react";

export default function ContactPage() {

  const [messages, setMessages] = useState<any[]>([]);

  useEffect(() => {

    fetch("/api/admin-contacts")
      .then(res => (res.ok ? res.json() : []))
      .then(data => setMessages(Array.isArray(data) ? data : []));

  }, []);

  return (

    <div className="p-6">

      <h1 className="text-2xl font-bold mb-6">
        Contact Messages
      </h1>

      {messages.map((m: any) => (

        <div key={m.id} className="border p-4 mb-3 rounded">

          <p><b>Name:</b> {m.name}</p>
          <p><b>Company:</b> {m.companyname}</p>
          <p><b>Mobile:</b> {m.mobileno}</p>
          <p><b>Message:</b> {m.message}</p>
          <p className="text-sm text-gray-500">{new Date(m.createdAt).toLocaleString()}</p>

        </div>

      ))}

    </div>

  );
}