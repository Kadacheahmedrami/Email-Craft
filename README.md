# 📋 Enhanced AI Email Template Generator
## System Flow
```mermaid
graph TD
    A["User Message"] --> B["Session Validation"]
    B --> C["Intent Analysis"]
    C --> D["Vector Search"]
    D --> E["Context Building"]
    E --> F["AI Generation"]
    F --> G["Response Processing"]
    G --> H["Template Output"]
    
    I["Session Memory"] --> E
    J["Template Database"] --> D
    K["Database Context"] --> E
    L["Image Assets"] --> E
```


# EmailCraft - System Diagrams

## 1. Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Frontend as Frontend<br/>(Next.js)
    participant Backend as Backend<br/>(API Routes)
    participant Gemini as Google Gemini<br/>(LLM)
    participant Gmail as Gmail API
    participant DB as PostgreSQL

    User->>Frontend: Login via Google OAuth
    Frontend->>Backend: Authenticate User
    Backend->>DB: Verify/Create User Session
    DB-->>Backend: Session Token
    Backend-->>Frontend: Auth Success
    
    User->>Frontend: Enter Email Prompt
    Frontend->>Backend: POST /api/chat (prompt)
    Backend->>DB: Create Chat & Message
    Backend->>Gemini: Send Prompt Request
    
    loop Stream Response
        Gemini-->>Backend: Stream AI Content
        Backend-->>Frontend: Stream Template
        Frontend-->>User: Display Real-time Preview
    end
    
    Backend->>DB: Save Generated Template
    DB-->>Backend: Confirm Save
    
    User->>Frontend: Edit & Customize Template
    Frontend->>Frontend: Live Preview Updates
    
    User->>Frontend: Click "Send Email"
    Frontend->>Backend: POST /api/send-email
    Backend->>DB: Verify User Credits
    
    alt Sufficient Credits
        Backend->>Gmail: Send Email via Gmail API
        Gmail-->>Backend: Email Sent Successfully
        Backend->>DB: Log EmailSend Record
        Backend->>DB: Deduct Credits
        Backend-->>Frontend: Success Response
        Frontend-->>User: "Email Sent Successfully"
    else Insufficient Credits
        Backend-->>Frontend: Error: No Credits
        Frontend-->>User: "Upgrade Plan Required"
    end
```

## 2. Database Schema Diagram

```mermaid
erDiagram
    User ||--o{ Chat : creates
    User ||--o{ EmailSend : sends
    User ||--o{ Subscription : has
    Chat ||--o{ Message : contains
    Chat ||--o{ EmailSend : from

    User {
        uuid id
        string email
        enum planType
        int credits
    }

    Chat {
        uuid id
        uuid userId
        string title
        text template
    }

    Message {
        uuid id
        uuid chatId
        enum role
        text content
    }

    EmailSend {
        uuid id
        uuid chatId
        uuid userId
        string subject
        json recipients
        enum status
    }

    Subscription {
        uuid id
        uuid userId
        enum planType
        enum status
        datetime periodEnd
    }
```

---

### Legend

**Plan Types**: FREE (10 credits/day) | PRO (100 credits/day) | ENTERPRISE (600 credits/day)

**Email Status**: PENDING | SENT | FAILED

**Subscription Status**: ACTIVE | CANCELLED | EXPIRED | PAST_DUE | PAUSED

**Credit Actions**: DAILY_RESET | USAGE | REFUND | BONUS | ADMIN_ADJUSTMENT
