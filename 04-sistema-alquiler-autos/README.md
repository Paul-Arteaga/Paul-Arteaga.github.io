# Sistema web de alquiler de vehículos · Vehicle rental web system

**ES:** Prototipo interactivo de mi proyecto de grado de Ingeniería de Sistemas (Universidad Privada Cumbre). Se abre en el navegador, sin instalar nada: `index.html`.

**EN:** Interactive prototype of my Systems Engineering degree project (Universidad Privada Cumbre). It opens in the browser with nothing to install: `index.html`.

---

## Español

### El problema
Una empresa de alquiler de autos llevaba reservas, contratos, pagos y disponibilidad a mano, en cuadernos y archivos sueltos. Eso causaba pérdida de información, demoras al consultar datos y poco control de la flota. El sistema junta todo en un solo lugar.

### Qué hace el sistema (según los requisitos de la tesis)
- **Usuarios, roles y permisos**, con registro de accesos (fecha, hora, IP y rol).
- **Clientes** y sus documentos, con estado vigente, observado o vencido.
- **Flota** y disponibilidad por fechas.
- **Reservas** con código único, modificación y cancelación con motivo.
- **Cotización** con tarifas por temporada y categoría, promociones con código e impuestos.
- **Contratos** con checklist del vehículo, **devolución** (kilometraje, combustible, observaciones) y **extensión**.
- **Mantenimiento** preventivo y correctivo.
- **Accesorios** con stock (silla de bebé, GPS, conductor adicional).
- **Reportes** de ocupación, ingresos, cancelaciones y mantenimiento.

Roles: Administrador, Recepcionista, Área de Mantenimiento y Cliente (web). En total, 19 requisitos funcionales y 16 casos de uso.

### Reglas de negocio
- Un auto no se puede reservar dos veces en fechas que se cruzan.
- Si la licencia del cliente está vencida, no se emite el contrato.
- Un auto en mantenimiento no aparece disponible.
- 5 intentos fallidos de ingreso bloquean la cuenta por un tiempo.

### Diseño y tecnología de la tesis
Metodología ICONIX con UML, arquitectura MVC. Laravel (PHP), MySQL, Bootstrap, HTML, CSS y JavaScript, con generación de PDF. Requisitos no funcionales: diseño responsive, carga en 2 segundos o menos, compatible con Chrome, Firefox y Edge.

### Qué es este prototipo
Una versión en JavaScript puro que corre en el navegador, con **datos de ejemplo**, para que cualquiera pueda probar el flujo sin servidor:
- Calendario de la flota de 14 días.
- Búsqueda y cotización con promo, IVA 13% y garantía; si no hay autos, sugiere alternativas.
- Reservas: emitir contrato (revisa la licencia), cambiar fechas, cancelar con motivo.
- Contratos: devolución (si hay daño, el auto pasa a mantenimiento) y extensión.
- Clientes con control de documento duplicado.
- Mantenimiento con control de choques de fechas.
- Tarifas y promociones editables, y reportes con exportación a CSV.
- Cambio de rol para ver lo que ve cada usuario, en español e inglés.

Los cambios se guardan solo en el navegador (localStorage). El botón "Reiniciar demo" vuelve a los datos de ejemplo.

### Pruebas
```
node tests/logic.test.mjs
```
Prueba los cruces de fechas, la disponibilidad, el mantenimiento, la búsqueda, la cotización con promo e IVA, la licencia vencida y el stock de accesorios.

---

## English

### The problem
A car rental company handled bookings, contracts, payments and availability by hand, in notebooks and loose files. Information got lost, lookups were slow and fleet control was weak. The system puts everything in one place.

### What the system does (from the thesis requirements)
- **Users, roles and permissions**, with an access log (date, time, IP and role).
- **Clients** and their documents, marked valid, flagged or expired.
- **Fleet** and availability by date.
- **Bookings** with a unique code, changes and cancellation with a reason.
- **Quotes** with seasonal and category rates, promo codes and taxes.
- **Contracts** with a vehicle checklist, **returns** (mileage, fuel, notes) and **extensions**.
- **Maintenance**, preventive and corrective.
- **Accessories** with stock (baby seat, GPS, additional driver).
- **Reports** on occupancy, income, cancellations and maintenance.

Roles: Administrator, Receptionist, Maintenance and Client (web). 19 functional requirements and 16 use cases in total.

### Business rules
- A car can't be booked twice for overlapping dates.
- If the client's licence has expired, no contract is issued.
- A car in maintenance doesn't show as available.
- 5 failed logins lock the account for a while.

### Thesis design and technology
ICONIX methodology with UML, MVC architecture. Laravel (PHP), MySQL, Bootstrap, HTML, CSS and JavaScript, with PDF generation. Non-functional requirements: responsive design, load time of 2 seconds or less, works in Chrome, Firefox and Edge.

### What this prototype is
A plain JavaScript version that runs in the browser with **sample data**, so anyone can try the flow without a server: 14-day fleet calendar, search and quote (promo, 13% VAT, deposit, alternatives when nothing fits), bookings (issue contract with licence check, change dates, cancel with reason), contracts (return, with damage sending the car to maintenance, and extension), clients with duplicate-ID check, maintenance with date-clash check, editable rates and promos, reports with CSV export, and a role switch, in Spanish and English.

Changes are kept only in the browser (localStorage). "Reset demo" restores the sample data.

### Tests
```
node tests/logic.test.mjs
```
