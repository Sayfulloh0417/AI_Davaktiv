# L3. DavAktiv_AI — Clean / Hexagonal Architecture

## Qatlamlar (Dependency Rule: bog'liqlik faqat ichkariga)

```mermaid
flowchart TB
    subgraph FD["Frameworks & Drivers — adapters/"]
        SQL["SqliteEmployeeRepository"]
        MEM["InMemory repositories"]
        TG["TelegramNotifier"]
        CON["ConsoleNotifier"]
        CLK["SystemClock"]
    end
    subgraph IA["Ports — application/ports.py"]
        P1["EmployeeRepository"]
        P2["AttendanceRepository"]
        P3["Notifier"]
        P4["Clock"]
    end
    subgraph UC["Use Cases — application/use_cases.py"]
        U1["RecordAttendance"]
        U2["GetDailySummary"]
    end
    subgraph EN["Entities — domain/"]
        E1["Employee"]
        E2["AttendanceRecord"]
        E3["rules: status, cooldown, threshold"]
    end
    SQL -.implements.-> P1
    MEM -.implements.-> P1
    MEM -.implements.-> P2
    TG -.implements.-> P3
    CON -.implements.-> P3
    CLK -.implements.-> P4
    U1 --> P1 & P2 & P3 & P4
    U2 --> P1 & P2 & P4
    U1 --> EN
    U2 --> EN
    DI["container.py (Dependency Injection)"] --> U1 & U2
    DI --> FD
```

## Hexagonal ko'rinish

```mermaid
flowchart LR
    CAM["📷 Kamera / API"] --> U["RecordAttendance"]
    subgraph CORE["Ilova yadrosi"]
        U --> D["Domain qoidalari"]
    end
    U --> PE(["port: EmployeeRepository"]) --> AS[("SQLite")]
    U --> PA(["port: AttendanceRepository"]) --> AM[("Xotira / DB")]
    U --> PN(["port: Notifier"]) --> AT["Telegram"]
    U --> PC(["port: Clock"]) --> AC["Tizim soati"]
```
