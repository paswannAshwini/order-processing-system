import { Component,OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { OrderService } from '../services/order.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet,CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private orderService = inject(OrderService);

  orders: any[] = [];
  pagination = { page: 1, limit: 20, total: 0, totalPages: 1 };
  
  selectedOrder: any = null;
  selectedOrderLogs: any[] = [];
  
  selectedFile: File | null = null;
  uploadStatus: string = '';
  isUploading: boolean = false;

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(page: number = 1): void {
    this.orderService.getOrders(page, this.pagination.limit).subscribe({
      next: (res) => {
        this.orders = res.orders;
        this.pagination = res.pagination;
      },
      error: (err) => console.error('Failed to load orders:', err)
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.selectedFile = input.files[0];
    }
  }

  uploadFile(): void {
    if (!this.selectedFile) return;
    this.isUploading = true;
    this.uploadStatus = 'Streaming CSV to backend...';

    this.orderService.uploadCsv(this.selectedFile).subscribe({
      next: () => {
        this.uploadStatus = 'CSV processing started in background!';
        this.isUploading = false;
        setTimeout(() => this.loadOrders(1), 1000);
      },
      error: (err) => {
        this.uploadStatus = 'Upload failed: ' + err.message;
        this.isUploading = false;
      }
    });
  }

  viewDetails(orderId: string): void {
    this.orderService.getOrderDetail(orderId).subscribe({
      next: (res) => {
        this.selectedOrder = res.order;
        this.selectedOrderLogs = res.logs;
      },
      error: (err) => console.error('Failed to load details:', err)
    });
  }

  retryOrder(orderId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.orderService.retryOrder(orderId).subscribe({
      next: () => {
        this.loadOrders(this.pagination.page);
        if (this.selectedOrder?.order_id === orderId) {
          this.viewDetails(orderId);
        }
      },
      error: (err) => console.error('Retry failed:', err)
    });
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'Placed': return 'badge badge-placed';
      case 'Shipped': return 'badge badge-shipped';
      case 'Cancelled': return 'badge badge-cancelled';
      case 'Needs attention': return 'badge badge-attention';
      default: return 'badge badge-progress';
    }
  }
}
