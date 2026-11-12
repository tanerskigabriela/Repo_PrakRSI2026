import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="notfound">
      <div className="container">
        <div className="notfound__code">404</div>
        <h1>Halaman tidak ditemukan</h1>
        <p>
          Alamat yang kamu buka tidak tersedia. Mungkin tautannya salah atau halaman
          sudah dipindahkan.
        </p>
        <Link to="/stalls" className="btn btn--primary">
          Kembali ke daftar warung
        </Link>
      </div>
    </div>
  );
}
